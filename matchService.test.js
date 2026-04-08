const request = require('supertest');
const express = require('express');
const redis = require('redis');

// 1. Mock Redis Client
jest.mock('redis', () => {
    const mClient = {
        on: jest.fn(),
        connect: jest.fn().mockResolvedValue(),
        isReady: true,
        get: jest.fn(),
        setEx: jest.fn(),
    };
    return { createClient: jest.fn(() => mClient) };
});

// 2. Mock Global Fetch API
global.fetch = jest.fn();

const matchRoutes = require('./matchService');

const app = express();
app.use(express.json());
app.use('/api/matches', matchRoutes);

describe('Match Service API', () => {
    let redisClient;

    beforeEach(() => {
        redisClient = redis.createClient();
        redisClient.isReady = true;
        jest.clearAllMocks();
    });

    describe('GET /api/matches/live', () => {
        it('should return cached matches from Redis if available (Cache Hit)', async () => {
            const mockCachedData = [{ match_id: 'c1', sport: 'tennis', status: 'live' }];
            
            // Simulate a Redis cache hit
            redisClient.get.mockResolvedValueOnce(JSON.stringify(mockCachedData));

            const res = await request(app).get('/api/matches/live?sport=tennis');

            expect(res.statusCode).toEqual(200);
            expect(res.body.source).toEqual('cache');
            expect(res.body.matches).toEqual(mockCachedData);
            
            expect(redisClient.get).toHaveBeenCalledWith('matches:live:tennis');
            expect(global.fetch).not.toHaveBeenCalled(); // Ensure external API was NOT called
        });

        it('should fetch from external API and save to Redis on cache miss (Cache Miss)', async () => {
            const mockApiResponse = {
                matches: [
                    { id: 'api1', sport: 'cricket', teams: ['ENG', 'NZ'], status: 'live', score: '50/0', start_time: '2026-04-07T12:00:00Z' }
                ]
            };

            // Simulate a Redis cache miss
            redisClient.get.mockResolvedValueOnce(null);
            
            // Simulate a successful external API fetch
            global.fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => mockApiResponse
            });

            const res = await request(app).get('/api/matches/live?sport=cricket');

            expect(res.statusCode).toEqual(200);
            expect(res.body.source).toEqual('api');
            expect(res.body.matches).toHaveLength(1);
            expect(res.body.matches[0].match_id).toEqual('api1'); // Verify formatting map worked

            expect(global.fetch).toHaveBeenCalledTimes(1);
            expect(redisClient.setEx).toHaveBeenCalledWith(
                'matches:live:cricket', 
                60, 
                expect.any(String) // Verifies that we attempted to save the mapped data to Redis
            );
        });

        it('should fall back to mock data if the external API request fails', async () => {
            // Simulate a Redis cache miss
            redisClient.get.mockResolvedValueOnce(null);
            
            // Simulate an external API failure (e.g., rate limit or network error)
            global.fetch.mockRejectedValueOnce(new Error('Simulated Network Error'));

            const res = await request(app).get('/api/matches/live');

            expect(res.statusCode).toEqual(200);
            expect(res.body.source).toEqual('mock');
            expect(res.body.matches).toBeDefined(); // Should contain the fallback mock array
        });

        it('should bypass Redis and fetch from API if Redis is not ready', async () => {
            redisClient.isReady = false;
            
            const mockApiResponse = {
                matches: [
                    { id: 'api2', sport: 'basketball', teams: ['LAL', 'CHI'], status: 'upcoming', score: '0-0', start_time: '2026-04-08T12:00:00Z' }
                ]
            };

            global.fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => mockApiResponse
            });

            const res = await request(app).get('/api/matches/live?sport=basketball');

            expect(res.statusCode).toEqual(200);
            expect(res.body.source).toEqual('api');
            expect(redisClient.get).not.toHaveBeenCalled();
            expect(redisClient.setEx).not.toHaveBeenCalled();
            expect(global.fetch).toHaveBeenCalledTimes(1);
        });
    });
});