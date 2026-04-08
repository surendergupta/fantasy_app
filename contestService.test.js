const request = require('supertest');
const express = require('express');
const { Pool } = require('pg');

// 1. Mock PostgreSQL
jest.mock('pg', () => {
    const mPool = {
        query: jest.fn(),
    };
    return { Pool: jest.fn(() => mPool) };
});

// 2. Mock User Service Authentication Middleware
jest.mock('./userService', () => ({
    authenticateToken: (req, res, next) => {
        req.user = { user_id: 1, email: 'admin@example.com' };
        next();
    }
}));

const contestRoutes = require('./contestService');

const app = express();
app.use(express.json());
app.use('/api/contests', contestRoutes);

describe('Contest Service API', () => {
    let pool;

    beforeEach(() => {
        pool = new Pool();
        jest.clearAllMocks();
    });

    describe('POST /api/contests', () => {
        it('should create a new contest successfully', async () => {
            const mockContest = {
                contest_id: 1,
                type: 'mega',
                entry_fee: '10.00',
                prize_pool: '1000.00',
                max_participants: 100,
                start_time: '2026-04-10T10:00:00Z'
            };
            pool.query.mockResolvedValueOnce({ rows: [mockContest] });

            const res = await request(app)
                .post('/api/contests')
                .send({
                    type: 'mega',
                    entry_fee: '10.00',
                    prize_pool: '1000.00',
                    max_participants: 100,
                    start_time: '2026-04-10T10:00:00Z'
                });

            expect(res.statusCode).toEqual(201);
            expect(res.body.message).toEqual('Contest created successfully');
            expect(res.body.contest).toEqual(mockContest);
        });
    });

    describe('GET /api/contests', () => {
        it('should fetch all contests', async () => {
            const mockContests = [
                { contest_id: 1, type: 'mega' },
                { contest_id: 2, type: 'h2h' }
            ];
            pool.query.mockResolvedValueOnce({ rows: mockContests });

            const res = await request(app).get('/api/contests');

            expect(res.statusCode).toEqual(200);
            expect(res.body.contests).toHaveLength(2);
            expect(res.body.contests).toEqual(mockContests);
        });
    });

    describe('GET /api/contests/:id', () => {
        it('should fetch a single contest by ID', async () => {
            const mockContest = { contest_id: 1, type: 'mega' };
            pool.query.mockResolvedValueOnce({ rows: [mockContest] });

            const res = await request(app).get('/api/contests/1');

            expect(res.statusCode).toEqual(200);
            expect(res.body.contest).toEqual(mockContest);
        });

        it('should return 404 if contest is not found', async () => {
            pool.query.mockResolvedValueOnce({ rows: [] });

            const res = await request(app).get('/api/contests/999');

            expect(res.statusCode).toEqual(404);
            expect(res.body.error).toEqual('Contest not found');
        });
    });

    describe('PUT /api/contests/:id', () => {
        it('should update a contest successfully', async () => {
            const mockContest = { contest_id: 1, type: 'updated_mega' };
            pool.query.mockResolvedValueOnce({ rows: [mockContest] });

            const res = await request(app)
                .put('/api/contests/1')
                .send({ type: 'updated_mega', entry_fee: '15.00', prize_pool: '1500.00', max_participants: 100, start_time: '2026-04-10T10:00:00Z' });

            expect(res.statusCode).toEqual(200);
            expect(res.body.message).toEqual('Contest updated successfully');
            expect(res.body.contest).toEqual(mockContest);
        });
    });

    describe('DELETE /api/contests/:id', () => {
        it('should delete a contest successfully', async () => {
            const mockContest = { contest_id: 1 };
            pool.query.mockResolvedValueOnce({ rows: [mockContest] });

            const res = await request(app).delete('/api/contests/1');

            expect(res.statusCode).toEqual(200);
            expect(res.body.message).toEqual('Contest deleted successfully');
        });
    });
});