const express = require('express');
const { createClient } = require('redis');

const router = express.Router();

// Redis connection setup
const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
const redisClient = createClient({ url: redisUrl });

redisClient.on('error', (err) => console.error('Redis Client Error', err));

redisClient.connect()
    .then(() => console.log('Connected to Redis'))
    .catch(err => console.error('Failed to connect to Redis', err));

// GET /api/contests/:id/leaderboard - Fetch real-time leaderboard (Public)
router.get('/:id/leaderboard', async (req, res) => {
    const { id } = req.params;
    const { top = 100 } = req.query; // Default to showing the top 100 participants

    try {
        if (!redisClient.isReady) {
            return res.status(500).json({ error: 'Redis connection not established' });
        }

        const leaderboardKey = `contest:${id}:leaderboard`;
        
        // Fetch top teams using Redis Sorted Sets (ZREVRANGE equivalent)
        const leaderboardData = await redisClient.zRangeWithScores(leaderboardKey, 0, top - 1, { REV: true });
        
        const formattedLeaderboard = leaderboardData.map((entry, index) => ({
            rank: index + 1,
            team_id: entry.value,
            score: entry.score
        }));

        res.json({ contest_id: id, leaderboard: formattedLeaderboard });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/contests/:id/leaderboard/update - Update a team's score (Internal/Admin)
router.post('/:id/leaderboard/update', async (req, res) => {
    const { id } = req.params;
    const { team_id, score } = req.body;

    try {
        const leaderboardKey = `contest:${id}:leaderboard`;
        await redisClient.zAdd(leaderboardKey, { score: Number(score), value: String(team_id) });
        res.json({ message: 'Leaderboard updated successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;