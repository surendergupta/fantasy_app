import React, { useState } from 'react';
import AuthComponent from './AuthComponent';
import LiveMatchesComponent from './LiveMatchesComponent';
import TeamBuilderComponent from './TeamBuilderComponent';
import LeaderboardComponent from './LeaderboardComponent';
import UserDashboardComponent from './UserDashboardComponent';
import PaymentComponent from './PaymentComponent';
import NotificationComponent from './NotificationComponent';

const App = () => {
    const [token, setToken] = useState(localStorage.getItem('token') || null);
    const [user, setUser] = useState(null); // Stores user details like wallet_balance
    const [currentView, setCurrentView] = useState('dashboard');
    const [selectedContestId, setSelectedContestId] = useState(1); // Default mock contest ID

    const handleAuthSuccess = (newToken, userData) => {
        setToken(newToken);
        setUser(userData);
        setCurrentView('dashboard');
    };

    const handleLogout = () => {
        localStorage.removeItem('token');
        setToken(null);
        setUser(null);
    };

    const handleBalanceUpdate = (newBalance) => {
        setUser(prev => ({ ...prev, wallet_balance: newBalance }));
    };

    const navButtonStyle = (isActive) => ({
        padding: '8px 16px',
        backgroundColor: isActive ? '#007bff' : 'transparent',
        color: 'white',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer',
        fontWeight: 'bold',
        transition: 'background-color 0.2s'
    });

    const renderNav = () => (
        <nav style={{ display: 'flex', alignItems: 'center', gap: '15px', padding: '15px 20px', backgroundColor: '#343a40', color: 'white', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
            <h2 style={{ margin: '0 20px 0 0', color: '#ffc107' }}>🏆 FantasyPro</h2>
            <button onClick={() => setCurrentView('dashboard')} style={navButtonStyle(currentView === 'dashboard')}>Dashboard</button>
            <button onClick={() => setCurrentView('matches')} style={navButtonStyle(currentView === 'matches')}>Live Matches</button>
            <button onClick={() => setCurrentView('team-builder')} style={navButtonStyle(currentView === 'team-builder')}>Build Team</button>
            <button onClick={() => setCurrentView('leaderboard')} style={navButtonStyle(currentView === 'leaderboard')}>Leaderboards</button>
            <button onClick={handleLogout} style={{ ...navButtonStyle(false), marginLeft: 'auto', backgroundColor: '#dc3545' }}>Logout</button>
        </nav>
    );

    const renderView = () => {
        switch (currentView) {
            case 'dashboard':
                return (
                    <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', marginTop: '20px' }}>
                        <div style={{ flex: '2 1 500px' }}>
                            <UserDashboardComponent token={token} user={user} />
                        </div>
                        <div style={{ flex: '1 1 300px', marginTop: '20px' }}>
                            <PaymentComponent token={token} onBalanceUpdate={handleBalanceUpdate} />
                        </div>
                    </div>
                );
            case 'matches':
                return <LiveMatchesComponent />;
            case 'team-builder':
                return (
                    <div style={{ padding: '20px' }}>
                        <TeamBuilderComponent 
                            contestId={selectedContestId} 
                            token={token} 
                            onTeamCreated={(team) => {
                                setCurrentView('leaderboard');
                            }} 
                        />
                    </div>
                );
            case 'leaderboard':
                return (
                    <div style={{ padding: '20px' }}>
                        <LeaderboardComponent contestId={selectedContestId} />
                    </div>
                );
            default:
                return <UserDashboardComponent token={token} user={user} />;
        }
    };

    return (
        <div style={{ fontFamily: 'system-ui, sans-serif', backgroundColor: '#f4f6f8', minHeight: '100vh', margin: 0, padding: 0 }}>
            {!token ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: '20px' }}>
                    <h1 style={{ color: '#333', marginBottom: '30px' }}>Welcome to FantasyPro 🏏⚽</h1>
                    <AuthComponent onAuthSuccess={handleAuthSuccess} />
                </div>
            ) : (
                <div>
                    {renderNav()}
                    <div style={{ position: 'fixed', bottom: '20px', right: '20px', zIndex: 1000 }}>
                        <NotificationComponent token={token} />
                    </div>
                    <main style={{ maxWidth: '1200px', margin: '0 auto', paddingBottom: '50px' }}>
                        {renderView()}
                    </main>
                </div>
            )}
        </div>
    );
};

export default App;