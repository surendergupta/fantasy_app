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

// POST /api/contests - Create a new contest (Protected)
router.post('/', authenticateToken, async (req, res) => {
    const { type, entry_fee, prize_pool, max_participants, start_time } = req.body;

    try {
        const result = await pool.query(
            'INSERT INTO Contests (type, entry_fee, prize_pool, max_participants, start_time) VALUES ($1, $2, $3, $4, $5) RETURNING *',
            [type, entry_fee, prize_pool, max_participants, start_time]
        );
        res.status(201).json({ message: 'Contest created successfully', contest: result.rows[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/contests - Get all contests (Public)
router.get('/', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM Contests ORDER BY start_time ASC');
        res.json({ contests: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/contests/:id - Get a single contest by ID (Public)
router.get('/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query('SELECT * FROM Contests WHERE contest_id = $1', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Contest not found' });
        }
        res.json({ contest: result.rows[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT /api/contests/:id - Update a contest (Protected)
router.put('/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;
    const { type, entry_fee, prize_pool, max_participants, start_time } = req.body;

    try {
        const result = await pool.query(
            'UPDATE Contests SET type = $1, entry_fee = $2, prize_pool = $3, max_participants = $4, start_time = $5 WHERE contest_id = $6 RETURNING *',
            [type, entry_fee, prize_pool, max_participants, start_time, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Contest not found' });
        }
        res.json({ message: 'Contest updated successfully', contest: result.rows[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE /api/contests/:id - Delete a contest (Protected)
router.delete('/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query('DELETE FROM Contests WHERE contest_id = $1 RETURNING *', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Contest not found' });
        }
        res.json({ message: 'Contest deleted successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;