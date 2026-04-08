const express = require('express');
const { MongoClient } = require('mongodb');

const router = express.Router();

// MongoDB connection setup
// Using credentials from your docker-compose.yml
const mongoUrl = process.env.MONGO_URL || 'mongodb://mongo_admin:secretpassword@localhost:27017';
const dbName = process.env.MONGO_DB_NAME || 'fantasy_sports';
let db;

MongoClient.connect(mongoUrl)
    .then(client => {
        console.log('Connected to MongoDB');
        db = client.db(dbName);
    })
    .catch(err => console.error('Failed to connect to MongoDB', err));

// GET /api/players - Fetch players with optional filters (Public)
router.get('/', async (req, res) => {
    const { sport, team } = req.query;

    try {
        if (!db) {
            return res.status(500).json({ error: 'Database connection not established' });
        }

        // Build query object dynamically based on query parameters
        const query = {};
        if (sport) query.sport = sport;
        if (team) query.team = team;

        const players = await db.collection('players').find(query).toArray();
        res.json({ players });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/players/:id - Get a single player by their custom player_id (Public)
router.get('/:id', async (req, res) => {
    const { id } = req.params;

    try {
        if (!db) return res.status(500).json({ error: 'Database connection not established' });

        const player = await db.collection('players').findOne({ player_id: id });
        if (!player) return res.status(404).json({ error: 'Player not found' });
        res.json({ player });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;