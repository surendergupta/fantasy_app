const express = require('express');
const { Pool } = require('pg');
const { createClient } = require('redis');
const notificationService = require('./notificationService');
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

// Redis connection setup
const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
const redisClient = createClient({ url: redisUrl });
redisClient.connect().catch(err => console.error('Failed to connect to Redis in Scoring Service', err));

// POST /api/scoring/update - Process live match data and update points (Protected/Admin)
router.post('/update', authenticateToken, async (req, res) => {
    const { contest_id, player_id, points } = req.body;

    if (!contest_id || !player_id || points === undefined) {
        return res.status(400).json({ error: 'Missing required fields: contest_id, player_id, points' });
    }

    try {
        // 1. Update points in PostgreSQL for all teams containing this player using a JSONB containment operator (@>)
        const playerJsonb = JSON.stringify([player_id]);
        const updateQuery = `
            UPDATE Teams 
            SET total_points = total_points + $1 
            WHERE contest_id = $2 AND selected_players @> $3::jsonb 
            RETURNING team_id, user_id, total_points
        `;
        
        const result = await pool.query(updateQuery, [points, contest_id, playerJsonb]);
        const updatedTeams = result.rows;

        // 2. Update Redis Leaderboard & 3. Send Real-Time Notifications
        const leaderboardKey = `contest:${contest_id}:leaderboard`;
        
        for (const team of updatedTeams) {
            if (redisClient.isReady) {
                await redisClient.zAdd(leaderboardKey, { score: Number(team.total_points), value: String(team.team_id) });
            }
            
            notificationService.sendNotification(team.user_id, {
                title: 'Live Score Update!',
                message: `Your team just earned ${points} points! New Total: ${team.total_points}`,
            });
        }

        res.json({ message: 'Scores updated successfully', updated_teams_count: updatedTeams.length });
    } catch (err) {
        console.error('Scoring error:', err);
        res.status(500).json({ error: 'Internal server error during scoring update' });
    }
});

module.exports = router;