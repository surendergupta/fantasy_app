const request = require('supertest');
const express = require('express');
const { router } = require('./userService');
const { Pool } = require('pg');
const bcrypt = require('bcrypt');

// Mock dependencies
jest.mock('pg', () => {
    const mPool = {
        query: jest.fn(),
    };
    return { Pool: jest.fn(() => mPool) };
});
jest.mock('bcrypt');

const app = express();
app.use(express.json());
app.use('/api/users', router);

describe('User Service API', () => {
    let pool;

    beforeEach(() => {
        pool = new Pool();
        jest.clearAllMocks();
    });

    describe('POST /api/users/register', () => {
        it('should register a new user successfully', async () => {
            pool.query.mockResolvedValueOnce({ rows: [] }); // User does not exist
            pool.query.mockResolvedValueOnce({ rows: [{ user_id: 1, email: 'test@example.com', role: 'registered', wallet_balance: 0 }] });
            bcrypt.hash.mockResolvedValue('hashedPassword');

            const res = await request(app)
                .post('/api/users/register')
                .send({ email: 'test@example.com', password: 'password123' });

            expect(res.statusCode).toEqual(201);
            expect(res.body.message).toEqual('User registered successfully');
            expect(res.body.user.email).toEqual('test@example.com');
        });

        it('should return 400 if email or password are missing', async () => {
            const res = await request(app)
                .post('/api/users/register')
                .send({ email: 'test@example.com' });

            expect(res.statusCode).toEqual(400);
            expect(res.body.error).toEqual('Email and password are required');
        });

        it('should return 409 if user already exists', async () => {
            pool.query.mockResolvedValueOnce({ rows: [{ user_id: 1, email: 'test@example.com' }] });

            const res = await request(app)
                .post('/api/users/register')
                .send({ email: 'test@example.com', password: 'password123' });

            expect(res.statusCode).toEqual(409);
            expect(res.body.error).toEqual('User already exists');
        });
    });

    describe('POST /api/users/login', () => {
        it('should login successfully and return a token', async () => {
            pool.query.mockResolvedValueOnce({
                rows: [{ user_id: 1, email: 'test@example.com', password_hash: 'hashedPassword', role: 'registered', wallet_balance: 0 }]
            });
            bcrypt.compare.mockResolvedValue(true);

            const res = await request(app)
                .post('/api/users/login')
                .send({ email: 'test@example.com', password: 'password123' });

            expect(res.statusCode).toEqual(200);
            expect(res.body.message).toEqual('Login successful');
            expect(res.body.token).toBeDefined();
        });

        it('should return 401 for invalid credentials', async () => {
            pool.query.mockResolvedValueOnce({ rows: [] }); // User not found

            const res = await request(app)
                .post('/api/users/login')
                .send({ email: 'test@example.com', password: 'wrongpassword' });

            expect(res.statusCode).toEqual(401);
            expect(res.body.error).toEqual('Invalid email or password');
        });
    });
});