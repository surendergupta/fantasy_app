import React, { useEffect, useState } from 'react';

const LeaderboardComponent = ({ contestId }) => {
    const [leaderboard, setLeaderboard] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchLeaderboard = async () => {
        setLoading(true);
        try {
            // Call the Redis-backed leaderboard service
            const response = await fetch(`http://localhost:3000/api/contests/${contestId}/leaderboard`);
            if (!response.ok) {
                throw new Error('Failed to fetch leaderboard');
            }
            const data = await response.json();
            setLeaderboard(data.leaderboard);
            setError(null);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // Fetch leaderboard whenever the contestId changes
    useEffect(() => {
        if (contestId) {
            fetchLeaderboard();
        }
    }, [contestId]);

    if (!contestId) {
        return <div style={{ padding: '20px', color: '#666' }}>Please select a contest to view the leaderboard.</div>;
    }

    return (
        <div className="leaderboard-panel" style={{ padding: '20px', border: '1px solid #ccc', borderRadius: '8px', maxWidth: '500px', backgroundColor: '#fff' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ marginTop: 0, marginBottom: 0 }}>Live Leaderboard</h3>
                <button onClick={fetchLeaderboard} style={{ padding: '6px 12px', cursor: 'pointer', backgroundColor: '#007bff', color: 'white', border: 'none', borderRadius: '4px' }}>
                    Refresh
                </button>
            </div>
            
            {loading ? (
                <p style={{ textAlign: 'center', color: '#666' }}>Loading standings...</p>
            ) : error ? (
                <p style={{ color: 'red' }}>Error: {error}</p>
            ) : leaderboard.length === 0 ? (
                <p style={{ textAlign: 'center', color: '#666' }}>No participants yet.</p>
            ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '15px' }}>
                    <thead>
                        <tr style={{ backgroundColor: '#f8f9fa', textAlign: 'left' }}>
                            <th style={{ padding: '10px', borderBottom: '2px solid #dee2e6' }}>Rank</th>
                            <th style={{ padding: '10px', borderBottom: '2px solid #dee2e6' }}>Team ID</th>
                            <th style={{ padding: '10px', borderBottom: '2px solid #dee2e6', textAlign: 'right' }}>Score</th>
                        </tr>
                    </thead>
                    <tbody>
                        {leaderboard.map((entry) => (
                            <tr key={entry.team_id}>
                                <td style={{ padding: '10px', borderBottom: '1px solid #eee', fontWeight: 'bold', color: '#555' }}>#{entry.rank}</td>
                                <td style={{ padding: '10px', borderBottom: '1px solid #eee' }}>{entry.team_id}</td>
                                <td style={{ padding: '10px', borderBottom: '1px solid #eee', textAlign: 'right', fontWeight: 'bold', color: '#28a745' }}>
                                    {entry.score}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
};

export default LeaderboardComponent;