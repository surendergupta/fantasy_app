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

// POST /api/teams - Create a new team (Protected)
router.post('/', authenticateToken, async (req, res) => {
    const { contest_id, selected_players } = req.body;
    const user_id = req.user.user_id; // Extracted from JWT token

    try {
        // TODO: Add budget constraints and match start time validation here
        const result = await pool.query(
            'INSERT INTO Teams (user_id, contest_id, selected_players) VALUES ($1, $2, $3) RETURNING *',
            [user_id, contest_id, JSON.stringify(selected_players)]
        );
        res.status(201).json({ message: 'Team created successfully', team: result.rows[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/teams - Get all teams for the authenticated user (Protected)
router.get('/', authenticateToken, async (req, res) => {
    const user_id = req.user.user_id;

    try {
        const result = await pool.query('SELECT * FROM Teams WHERE user_id = $1', [user_id]);
        res.json({ teams: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/teams/:id - Get a specific team by ID (Protected)
router.get('/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;
    const user_id = req.user.user_id;

    try {
        const result = await pool.query('SELECT * FROM Teams WHERE team_id = $1 AND user_id = $2', [id, user_id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Team not found or unauthorized' });
        }
        res.json({ team: result.rows[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT /api/teams/:id - Update player selections for a team (Protected)
router.put('/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;
    const { selected_players } = req.body;
    const user_id = req.user.user_id;

    try {
        // TODO: Add budget constraints and match start time validation here
        const result = await pool.query(
            'UPDATE Teams SET selected_players = $1 WHERE team_id = $2 AND user_id = $3 RETURNING *',
            [JSON.stringify(selected_players), id, user_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Team not found or unauthorized' });
        }
        res.json({ message: 'Team updated successfully', team: result.rows[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE /api/teams/:id - Delete a team (Protected)
router.delete('/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;
    const user_id = req.user.user_id;

    try {
        const result = await pool.query('DELETE FROM Teams WHERE team_id = $1 AND user_id = $2 RETURNING *', [id, user_id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Team not found or unauthorized' });
        }
        res.json({ message: 'Team deleted successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;