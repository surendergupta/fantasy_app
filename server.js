const express = require('express');
const app = express();
const http = require('http');
const port = process.env.PORT || 3000;
const { router: userRoutes, authenticateToken } = require('./userService');
const contestRoutes = require('./contestService');
const teamRoutes = require('./teamService');
const playerRoutes = require('./playerService');
const leaderboardRoutes = require('./leaderboardService');
const paymentRoutes = require('./paymentService');
const notificationService = require('./notificationService');
const scoringRoutes = require('./scoringService');
const matchRoutes = require('./matchService');

// Create HTTP server to attach Socket.io alongside Express
const server = http.createServer(app);
notificationService.init(server);

// Middleware to parse JSON bodies
app.use(express.json());

// Mount User Service endpoints
app.use('/api/users', userRoutes);
app.use('/api/contests', contestRoutes);
app.use('/api/contests', leaderboardRoutes); // Mounts to /api/contests/:id/leaderboard
app.use('/api/teams', teamRoutes);
app.use('/api/players', playerRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/scoring', scoringRoutes);
app.use('/api/matches', matchRoutes);

app.get('/health', (req, res) => res.send('API Gateway is running'));

// Example Endpoint: Trigger a test notification to the authenticated user
app.post('/api/notifications/test', authenticateToken, (req, res) => {
    const message = req.body.message || 'This is a test notification!';
    notificationService.sendNotification(req.user.user_id, { title: 'Alert', message });
    res.json({ message: 'Notification sent successfully' });
});

server.listen(port, () => {
    console.log(`Fantasy Sports API Gateway running on port ${port}`);
});