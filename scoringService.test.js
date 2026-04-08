const request = require('supertest');
const express = require('express');
const { Pool } = require('pg');
const redis = require('redis');
const notificationService = require('./notificationService');

// 1. Mock PostgreSQL
jest.mock('pg', () => {
    const mPool = {
        query: jest.fn(),
    };
    return { Pool: jest.fn(() => mPool) };
});

// 2. Mock Redis
jest.mock('redis', () => {
    const mClient = {
        connect: jest.fn().mockResolvedValue(),
        isReady: true,
        zAdd: jest.fn(),
    };
    return { createClient: jest.fn(() => mClient) };
});

// 3. Mock Notification Service
jest.mock('./notificationService', () => ({
    sendNotification: jest.fn(),
}));

// 4. Mock User Service Authentication Middleware
jest.mock('./userService', () => ({
    authenticateToken: (req, res, next) => {
        req.user = { user_id: 1, email: 'admin@example.com' };
        next();
    }
}));

const scoringRoutes = require('./scoringService');

const app = express();
app.use(express.json());
app.use('/api/scoring', scoringRoutes);

describe('Scoring Service API', () => {
    let pool;
    let redisClient;

    beforeEach(() => {
        pool = new Pool();
        redisClient = redis.createClient();
        jest.clearAllMocks();
    });

    describe('POST /api/scoring/update', () => {
        it('should successfully update database, redis, and send notifications', async () => {
            const mockUpdatedTeams = [
                { team_id: 10, user_id: 100, total_points: '50.00' },
                { team_id: 11, user_id: 101, total_points: '60.00' }
            ];
            
            // Mock the PostgreSQL update query to return 2 teams that had the player
            pool.query.mockResolvedValueOnce({ rows: mockUpdatedTeams });

            const res = await request(app)
                .post('/api/scoring/update')
                .send({ contest_id: 1, player_id: 99, points: 10 });

            expect(res.statusCode).toEqual(200);
            expect(res.body.message).toEqual('Scores updated successfully');
            expect(res.body.updated_teams_count).toEqual(2);

            // Verify Redis Leaderboard updates were triggered
            expect(redisClient.zAdd).toHaveBeenCalledTimes(2);
            expect(redisClient.zAdd).toHaveBeenCalledWith('contest:1:leaderboard', { score: 50, value: '10' });
            expect(redisClient.zAdd).toHaveBeenCalledWith('contest:1:leaderboard', { score: 60, value: '11' });

            // Verify Real-time Notifications were sent to the respective users
            expect(notificationService.sendNotification).toHaveBeenCalledTimes(2);
            expect(notificationService.sendNotification).toHaveBeenCalledWith(100, expect.any(Object));
            expect(notificationService.sendNotification).toHaveBeenCalledWith(101, expect.any(Object));
        });

        it('should return 400 if required fields are missing', async () => {
            const res = await request(app)
                .post('/api/scoring/update')
                .send({ contest_id: 1, points: 10 }); // Missing player_id

            expect(res.statusCode).toEqual(400);
            expect(res.body.error).toContain('Missing required fields');
            
            expect(pool.query).not.toHaveBeenCalled();
            expect(redisClient.zAdd).not.toHaveBeenCalled();
        });
    });
});