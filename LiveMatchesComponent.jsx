import React, { useEffect, useState } from 'react';

const LiveMatchesComponent = ({ sportFilter }) => {
    const [matches, setMatches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [note, setNote] = useState('');

    const fetchMatches = async () => {
        setLoading(true);
        try {
            let url = 'http://localhost:3000/api/matches/live';
            if (sportFilter) {
                url += `?sport=${sportFilter}`;
            }
            
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error('Failed to fetch live matches');
            }
            
            const data = await response.json();
            setMatches(data.matches || []);
            setNote(data.note || '');
            setError(null);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchMatches();
    }, [sportFilter]);

    return (
        <div style={{ padding: '20px', maxWidth: '900px', margin: '0 auto', fontFamily: 'sans-serif' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h2 style={{ margin: 0 }}>Live Matches</h2>
                <button 
                    onClick={fetchMatches}
                    style={{ padding: '8px 16px', backgroundColor: '#007bff', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
                >
                    Refresh
                </button>
            </div>

            {note && <div style={{ marginBottom: '15px', padding: '12px', backgroundColor: '#fff3cd', color: '#856404', border: '1px solid #ffeeba', borderRadius: '4px', fontSize: '14px' }}>{note}</div>}
            
            {loading ? (
                <p style={{ color: '#666' }}>Loading live matches...</p>
            ) : error ? (
                <p style={{ color: 'red' }}>Error: {error}</p>
            ) : matches.length === 0 ? (
                <p style={{ color: '#666' }}>No live matches at the moment.</p>
            ) : (
                <div style={{ display: 'grid', gap: '20px', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}>
                    {matches.map(match => (
                        <div key={match.match_id} style={{ border: '1px solid #ddd', borderRadius: '8px', padding: '15px', backgroundColor: '#fff', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
                                <span style={{ textTransform: 'uppercase', fontSize: '12px', fontWeight: 'bold', color: '#555', backgroundColor: '#eee', padding: '4px 8px', borderRadius: '12px' }}>{match.sport}</span>
                                <span style={{ fontSize: '12px', fontWeight: 'bold', color: match.status === 'live' ? '#dc3545' : '#28a745', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                    {match.status === 'live' && <span style={{ display: 'inline-block', width: '8px', height: '8px', backgroundColor: '#dc3545', borderRadius: '50%' }}></span>}
                                    {match.status.toUpperCase()}
                                </span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                                <h3 style={{ margin: 0, fontSize: '20px', color: '#333' }}>{match.teams[0]}</h3>
                                <span style={{ fontSize: '14px', color: '#999', fontWeight: 'bold' }}>vs</span>
                                <h3 style={{ margin: 0, fontSize: '20px', color: '#333' }}>{match.teams[1]}</h3>
                            </div>
                            <div style={{ textAlign: 'center', padding: '12px', backgroundColor: '#f8f9fa', border: '1px solid #eee', borderRadius: '4px', fontWeight: 'bold', fontSize: '18px', color: '#0056b3' }}>
                                {match.live_score || 'Upcoming'}
                            </div>
                            <div style={{ marginTop: '12px', fontSize: '12px', color: '#888', textAlign: 'center' }}>
                                Starts: {new Date(match.start_time).toLocaleString()}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default LiveMatchesComponent;