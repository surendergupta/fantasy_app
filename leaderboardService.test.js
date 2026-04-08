const request = require('supertest');
const express = require('express');
const redis = require('redis');

// Mock Redis client
jest.mock('redis', () => {
    const mClient = {
        on: jest.fn(),
        connect: jest.fn().mockResolvedValue(),
        isReady: true,
        zRangeWithScores: jest.fn(),
        zAdd: jest.fn(),
    };
    return { createClient: jest.fn(() => mClient) };
});

const leaderboardRoutes = require('./leaderboardService');

const app = express();
app.use(express.json());
app.use('/api/contests', leaderboardRoutes);

describe('Leaderboard Service API', () => {
    let redisClient;

    beforeEach(() => {
        redisClient = redis.createClient();
        redisClient.isReady = true; // Ensure it starts as true for most tests
        jest.clearAllMocks();
    });

    describe('GET /api/contests/:id/leaderboard', () => {
        it('should fetch the real-time leaderboard successfully', async () => {
            const mockRedisData = [
                { value: '101', score: 250 },
                { value: '102', score: 210 }
            ];
            
            // Mock the Redis Sorted Set return value
            redisClient.zRangeWithScores.mockResolvedValueOnce(mockRedisData);

            const res = await request(app).get('/api/contests/1/leaderboard?top=10');

            expect(res.statusCode).toEqual(200);
            expect(res.body.contest_id).toEqual('1');
            expect(res.body.leaderboard).toHaveLength(2);
            expect(res.body.leaderboard[0]).toEqual({ rank: 1, team_id: '101', score: 250 });
            expect(res.body.leaderboard[1]).toEqual({ rank: 2, team_id: '102', score: 210 });
            expect(redisClient.zRangeWithScores).toHaveBeenCalledWith('contest:1:leaderboard', 0, 9, { REV: true });
        });

        it('should return 500 if Redis connection is not ready', async () => {
            redisClient.isReady = false;

            const res = await request(app).get('/api/contests/1/leaderboard');

            expect(res.statusCode).toEqual(500);
            expect(res.body.error).toEqual('Redis connection not established');
        });
    });

    describe('POST /api/contests/:id/leaderboard/update', () => {
        it('should update a team score successfully', async () => {
            redisClient.zAdd.mockResolvedValueOnce(1); // Mocks the number of items added

            const res = await request(app)
                .post('/api/contests/1/leaderboard/update')
                .send({ team_id: 105, score: 300 });

            expect(res.statusCode).toEqual(200);
            expect(res.body.message).toEqual('Leaderboard updated successfully');
            
            // Make sure the number value and string team_id are parsed correctly into the Redis ZADD
            expect(redisClient.zAdd).toHaveBeenCalledWith('contest:1:leaderboard', { score: 300, value: '105' });
        });
    });
});