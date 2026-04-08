const express = require('express');
const { createClient } = require('redis');

const router = express.Router();

// Redis connection setup
const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
const redisClient = createClient({ url: redisUrl });

redisClient.on('error', (err) => console.error('Redis Client Error in Match Service', err));

redisClient.connect()
    .then(() => console.log('Connected to Redis in Match Service'))
    .catch(err => console.error('Failed to connect to Redis', err));

// GET /api/matches/live - Fetch live matches from an external sports API (Public)
router.get('/live', async (req, res) => {
    const { sport } = req.query;
    const cacheKey = `matches:live:${sport || 'all'}`;

    try {
        // 1. Check if the data is already in the Redis cache
        if (redisClient.isReady) {
            const cachedMatches = await redisClient.get(cacheKey);
            if (cachedMatches) {
                return res.json({ matches: JSON.parse(cachedMatches), source: 'cache' });
            }
        }

        // 2. Cache miss: Fetch from External API
        // Replace with your actual external sports API endpoint and key
        const externalApiUrl = process.env.SPORTS_API_URL || 'https://api.example-sports.com/v1/matches/live';
        const apiKey = process.env.SPORTS_API_KEY || 'demo_key';

        // Constructing the URL with query parameters
        const url = new URL(externalApiUrl);
        if (sport) {
            url.searchParams.append('sport', sport);
        }
        url.searchParams.append('apikey', apiKey);

        // Fetch live match data (Using native fetch available in Node.js 18+)
        const response = await fetch(url.toString());
        
        if (!response.ok) {
            throw new Error(`External API responded with status: ${response.status}`);
        }

        const data = await response.json();
        
        // Map the external data to your application's expected format
        const formattedMatches = data.matches ? data.matches.map(match => ({
            match_id: match.id,
            sport: match.sport,
            teams: match.teams,
            status: match.status,
            live_score: match.score,
            start_time: match.start_time
        })) : [];

        // 3. Save to Redis cache with a Time-To-Live (TTL) of 60 seconds
        if (redisClient.isReady) {
            await redisClient.setEx(cacheKey, 60, JSON.stringify(formattedMatches));
        }

        res.json({ matches: formattedMatches, source: 'api' });
    } catch (err) {
        console.error('Error fetching live matches, falling back to mock data:', err.message);
        
        // Fallback mock data for development purposes
        const mockMatches = [
            { match_id: 'm1', sport: 'cricket', teams: ['IND', 'AUS'], status: 'live', live_score: 'IND 150/2', start_time: new Date().toISOString() },
            { match_id: 'm2', sport: 'football', teams: ['ARS', 'CHE'], status: 'live', live_score: '1-0', start_time: new Date().toISOString() }
        ];
        
        res.json({ 
            matches: mockMatches,
            note: 'This is mock data. Configure SPORTS_API_URL and SPORTS_API_KEY to fetch real data.',
            source: 'mock'
        });
    }
});

module.exports = router;