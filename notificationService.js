const socketIo = require('socket.io');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_for_fantasy_app';
let io;

// In-memory mapping of user_id to socket.id
const connectedUsers = new Map();

const init = (server) => {
    io = socketIo(server, {
        cors: {
            origin: '*', // Configure this to your frontend URL in production
            methods: ['GET', 'POST']
        }
    });

    // Authentication middleware for WebSockets
    io.use((socket, next) => {
        const token = socket.handshake.auth.token || socket.handshake.query.token;
        if (!token) {
            return next(new Error('Authentication error: Token missing'));
        }
        jwt.verify(token, JWT_SECRET, (err, decoded) => {
            if (err) return next(new Error('Authentication error: Invalid token'));
            socket.user = decoded; // Attach user info to the socket
            next();
        });
    });

    io.on('connection', (socket) => {
        const userId = socket.user.user_id;
        connectedUsers.set(userId, socket.id);
        console.log(`User ${userId} connected to notifications with socket ${socket.id}`);

        socket.on('disconnect', () => {
            connectedUsers.delete(userId);
            console.log(`User ${userId} disconnected from notifications`);
        });
    });
};

// Function to send a notification to a specific user
const sendNotification = (userId, payload) => {
    if (io) {
        const socketId = connectedUsers.get(userId);
        if (socketId) {
            io.to(socketId).emit('notification', payload);
        }
    }
};

module.exports = { init, sendNotification };