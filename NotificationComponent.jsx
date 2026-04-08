import React, { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

const NotificationComponent = ({ token }) => {
    const [notifications, setNotifications] = useState([]);
    const [isConnected, setIsConnected] = useState(false);

    useEffect(() => {
        // Don't attempt connection if no token is provided
        if (!token) return;

        // Initialize Socket.io connection pointing to your API Gateway
        const socket = io('http://localhost:3000', {
            auth: {
                token: token
            }
        });

        socket.on('connect', () => {
            console.log('Connected to notification server');
            setIsConnected(true);
        });

        // Listen for the 'notification' event emitted by notificationService.js
        socket.on('notification', (payload) => {
            console.log('New notification received:', payload);
            // Add the new notification to the beginning of the list
            setNotifications((prev) => [payload, ...prev]);
        });

        socket.on('connect_error', (err) => {
            console.error('Socket connection error:', err.message);
            setIsConnected(false);
        });

        // Cleanup: Disconnect when the component unmounts
        return () => {
            socket.disconnect();
        };
    }, [token]); // Re-run if the token changes

    return (
        <div className="notifications-panel" style={{ padding: '15px', border: '1px solid #ccc', borderRadius: '8px', maxWidth: '350px' }}>
            <h3 style={{ marginTop: 0 }}>
                Live Alerts {isConnected ? '🟢' : '🔴'}
            </h3>
            {notifications.length === 0 ? (
                <p style={{ color: '#666' }}>No new notifications.</p>
            ) : (
                <ul style={{ listStyleType: 'none', padding: 0, margin: 0 }}>
                    {notifications.map((notif, index) => (
                        <li key={index} style={{ padding: '10px', marginBottom: '10px', backgroundColor: '#eef6fc', borderRadius: '4px', borderLeft: '4px solid #007bff' }}>
                            <strong style={{ display: 'block', marginBottom: '4px' }}>{notif.title}</strong>
                            <span style={{ fontSize: '14px', color: '#333' }}>{notif.message}</span>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default NotificationComponent;