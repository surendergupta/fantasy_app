const express = require('express');
const { Pool } = require('pg');
const { authenticateToken } = require('./userService');

const router = express.Router();

// PostgreSQL connection pool
const pool = new Pool({
    user: process.env.POSTGRES_USER || 'fantasy_admin',
    host: process.env.POSTGRES_HOST || 'localhost',
    database: process.env.POSTGRES_DB || 'fantasy_sports',
    password: process.env.POSTGRES_PASSWORD || 'secretpassword',
    port: process.env.POSTGRES_PORT || 5432,
});

// POST /api/payments/deposit - Add funds to user wallet (Protected)
router.post('/deposit', authenticateToken, async (req, res) => {
    const { amount } = req.body;
    const user_id = req.user.user_id;

    if (!amount || amount <= 0) {
        return res.status(400).json({ error: 'Invalid deposit amount' });
    }

    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // Update user's wallet balance
        const userResult = await client.query(
            'UPDATE Users SET wallet_balance = wallet_balance + $1 WHERE user_id = $2 RETURNING wallet_balance',
            [amount, user_id]
        );

        // Record the transaction
        const transactionResult = await client.query(
            "INSERT INTO Transactions (user_id, type, amount, status) VALUES ($1, 'deposit', $2, 'completed') RETURNING *",
            [user_id, amount]
        );

        await client.query('COMMIT');
        res.status(200).json({ 
            message: 'Deposit successful', 
            balance: userResult.rows[0].wallet_balance,
            transaction: transactionResult.rows[0]
        });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error('Deposit error:', err);
        res.status(500).json({ error: 'Internal server error during deposit' });
    } finally {
        client.release();
    }
});

// POST /api/payments/withdraw - Withdraw funds from user wallet (Protected)
router.post('/withdraw', authenticateToken, async (req, res) => {
    const { amount } = req.body;
    const user_id = req.user.user_id;

    if (!amount || amount <= 0) {
        return res.status(400).json({ error: 'Invalid withdrawal amount' });
    }

    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // Check current balance to ensure sufficient funds
        const balanceCheck = await client.query('SELECT wallet_balance FROM Users WHERE user_id = $1', [user_id]);
        const currentBalance = balanceCheck.rows[0].wallet_balance;

        if (currentBalance < amount) {
            await client.query('ROLLBACK');
            return res.status(400).json({ error: 'Insufficient funds' });
        }

        // Deduct from wallet balance
        const userResult = await client.query(
            'UPDATE Users SET wallet_balance = wallet_balance - $1 WHERE user_id = $2 RETURNING wallet_balance',
            [amount, user_id]
        );

        // Record the transaction
        const transactionResult = await client.query(
            "INSERT INTO Transactions (user_id, type, amount, status) VALUES ($1, 'withdrawal', $2, 'completed') RETURNING *",
            [user_id, amount]
        );

        await client.query('COMMIT');
        res.status(200).json({ 
            message: 'Withdrawal successful', 
            balance: userResult.rows[0].wallet_balance,
            transaction: transactionResult.rows[0]
        });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error('Withdrawal error:', err);
        res.status(500).json({ error: 'Internal server error during withdrawal' });
    } finally {
        client.release();
    }
});

// GET /api/payments/transactions - Get user transaction history (Protected)
router.get('/transactions', authenticateToken, async (req, res) => {
    const user_id = req.user.user_id;

    try {
        const result = await pool.query('SELECT * FROM Transactions WHERE user_id = $1 ORDER BY created_at DESC', [user_id]);
        res.status(200).json({ transactions: result.rows });
    } catch (err) {
        console.error('Transaction history error:', err);
        res.status(500).json({ error: 'Internal server error fetching transactions' });
    }
});

module.exports = router;