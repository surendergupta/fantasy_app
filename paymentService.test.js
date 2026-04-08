const request = require('supertest');
const express = require('express');
const { Pool } = require('pg');

// Mock the PostgreSQL pool and client for transactions
jest.mock('pg', () => {
    const mClient = {
        query: jest.fn(),
        release: jest.fn(),
    };
    const mPool = {
        connect: jest.fn(() => mClient),
        query: jest.fn(), // for pool.query without a checked-out client
    };
    return { Pool: jest.fn(() => mPool) };
});

// Mock the authentication middleware to simulate a logged-in user
jest.mock('./userService', () => ({
    authenticateToken: (req, res, next) => {
        req.user = { user_id: 1, email: 'test_user@example.com' };
        next();
    }
}));

const paymentRoutes = require('./paymentService');

const app = express();
app.use(express.json());
app.use('/api/payments', paymentRoutes);

describe('Payment Service API', () => {
    let pool;
    let client;

    beforeEach(() => {
        pool = new Pool();
        client = pool.connect();
        jest.clearAllMocks();
    });

    describe('POST /api/payments/deposit', () => {
        it('should deposit funds successfully and commit the transaction', async () => {
            // Mock the series of query responses during a successful transaction
            client.query.mockResolvedValueOnce(); // BEGIN
            client.query.mockResolvedValueOnce({ rows: [{ wallet_balance: '150.00' }] }); // UPDATE Users
            client.query.mockResolvedValueOnce({ rows: [{ transaction_id: 1, amount: '50.00', type: 'deposit', status: 'completed' }] }); // INSERT Transactions
            client.query.mockResolvedValueOnce(); // COMMIT

            const res = await request(app)
                .post('/api/payments/deposit')
                .send({ amount: 50 });

            expect(res.statusCode).toEqual(200);
            expect(res.body.message).toEqual('Deposit successful');
            expect(res.body.balance).toEqual('150.00');
            expect(client.query).toHaveBeenCalledWith('BEGIN');
            expect(client.query).toHaveBeenCalledWith('COMMIT');
            expect(client.release).toHaveBeenCalled();
        });

        it('should return 400 if the deposit amount is missing or invalid', async () => {
            const res = await request(app)
                .post('/api/payments/deposit')
                .send({ amount: -10 });

            expect(res.statusCode).toEqual(400);
            expect(res.body.error).toEqual('Invalid deposit amount');
            expect(client.query).not.toHaveBeenCalled(); // Ensure the DB wasn't hit
        });

        it('should rollback the transaction if a database error occurs', async () => {
            client.query.mockResolvedValueOnce(); // BEGIN
            client.query.mockRejectedValueOnce(new Error('Simulated DB connection drop')); // UPDATE Users fails
            client.query.mockResolvedValueOnce(); // ROLLBACK

            const res = await request(app)
                .post('/api/payments/deposit')
                .send({ amount: 50 });

            expect(res.statusCode).toEqual(500);
            expect(client.query).toHaveBeenCalledWith('ROLLBACK');
            expect(client.release).toHaveBeenCalled();
        });
    });

    describe('POST /api/payments/withdraw', () => {
        it('should withdraw funds successfully if balance is sufficient', async () => {
            client.query.mockResolvedValueOnce(); // BEGIN
            client.query.mockResolvedValueOnce({ rows: [{ wallet_balance: '200.00' }] }); // SELECT wallet_balance
            client.query.mockResolvedValueOnce({ rows: [{ wallet_balance: '150.00' }] }); // UPDATE Users
            client.query.mockResolvedValueOnce({ rows: [{ transaction_id: 2, amount: '50.00', type: 'withdrawal', status: 'completed' }] }); // INSERT Transactions
            client.query.mockResolvedValueOnce(); // COMMIT

            const res = await request(app)
                .post('/api/payments/withdraw')
                .send({ amount: 50 });

            expect(res.statusCode).toEqual(200);
            expect(res.body.message).toEqual('Withdrawal successful');
            expect(res.body.balance).toEqual('150.00');
            expect(client.query).toHaveBeenCalledWith('COMMIT');
        });

        it('should return 400 and rollback if the user has insufficient funds', async () => {
            client.query.mockResolvedValueOnce(); // BEGIN
            client.query.mockResolvedValueOnce({ rows: [{ wallet_balance: '30.00' }] }); // SELECT wallet_balance (less than 50)
            client.query.mockResolvedValueOnce(); // ROLLBACK

            const res = await request(app)
                .post('/api/payments/withdraw')
                .send({ amount: 50 });

            expect(res.statusCode).toEqual(400);
            expect(res.body.error).toEqual('Insufficient funds');
            expect(client.query).toHaveBeenCalledWith('ROLLBACK');
        });
    });

    describe('GET /api/payments/transactions', () => {
        it('should fetch the transaction history for the authenticated user', async () => {
            const mockTransactions = [{ transaction_id: 1, type: 'deposit', amount: '50.00' }];
            pool.query.mockResolvedValueOnce({ rows: mockTransactions });

            const res = await request(app).get('/api/payments/transactions');

            expect(res.statusCode).toEqual(200);
            expect(res.body.transactions).toHaveLength(1);
            expect(res.body.transactions).toEqual(mockTransactions);
        });
    });
});