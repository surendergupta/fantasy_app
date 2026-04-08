import React, { useState, useEffect } from 'react';

const TeamBuilderComponent = ({ contestId, token, onTeamCreated }) => {
    const [players, setPlayers] = useState([]);
    const [selectedPlayers, setSelectedPlayers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);

    const MAX_PLAYERS = 11;
    const MAX_BUDGET = 100;

    // Calculate remaining budget
    const currentBudget = selectedPlayers.reduce((sum, p) => sum + (p.price || 10), 0);
    const remainingBudget = MAX_BUDGET - currentBudget;

    useEffect(() => {
        const fetchPlayers = async () => {
            setLoading(true);
            try {
                // Fetch players from the MongoDB Player Service
                const response = await fetch('http://localhost:3000/api/players');
                if (!response.ok) {
                    throw new Error('Failed to fetch players');
                }
                const data = await response.json();
                // Give mock prices if missing from DB for budget tracking
                const playersWithPrices = data.players.map(p => ({
                    ...p,
                    price: p.price || Math.floor(Math.random() * 4) + 7 
                }));
                setPlayers(playersWithPrices);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchPlayers();
    }, []);

    const togglePlayerSelection = (player) => {
        const isSelected = selectedPlayers.some(p => p.player_id === player.player_id);
        
        if (isSelected) {
            // Remove player
            setSelectedPlayers(selectedPlayers.filter(p => p.player_id !== player.player_id));
        } else {
            // Add player (Validate constraints)
            if (selectedPlayers.length >= MAX_PLAYERS) {
                alert(`You can only select up to ${MAX_PLAYERS} players.`);
                return;
            }
            if (remainingBudget - player.price < 0) {
                alert('Not enough budget to select this player.');
                return;
            }
            setSelectedPlayers([...selectedPlayers, player]);
        }
    };

    const handleSubmitTeam = async () => {
        if (selectedPlayers.length !== MAX_PLAYERS) {
            alert(`Please select exactly ${MAX_PLAYERS} players.`);
            return;
        }

        setSaving(true);
        setError(null);

        try {
            const response = await fetch('http://localhost:3000/api/teams', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}` // Protect the route
                },
                body: JSON.stringify({
                    contest_id: contestId,
                    // Save only the player IDs or minimal player objects
                    selected_players: selectedPlayers.map(p => ({ player_id: p.player_id, name: p.name })) 
                }),
            });

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || 'Failed to save team');
            }

            alert('Team created successfully!');
            if (onTeamCreated) onTeamCreated(data.team);
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div>Loading players...</div>;
    if (error) return <div style={{ color: 'red' }}>Error: {error}</div>;

    return (
        <div style={{ padding: '20px', border: '1px solid #ccc', borderRadius: '8px', maxWidth: '600px', backgroundColor: '#fff' }}>
            <h2 style={{ marginTop: 0 }}>Create Your Team</h2>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', backgroundColor: '#f0f8ff', padding: '10px', borderRadius: '4px', marginBottom: '15px' }}>
                <strong>Players: {selectedPlayers.length} / {MAX_PLAYERS}</strong>
                <strong>Budget: {remainingBudget} / {MAX_BUDGET}</strong>
            </div>

            <div style={{ maxHeight: '400px', overflowY: 'auto', marginBottom: '15px', border: '1px solid #eee' }}>
                {players.map(player => {
                    const isSelected = selectedPlayers.some(p => p.player_id === player.player_id);
                    return (
                        <div key={player.player_id} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px', borderBottom: '1px solid #eee', backgroundColor: isSelected ? '#e6ffe6' : 'transparent' }}>
                            <div>
                                <div style={{ fontWeight: 'bold' }}>{player.name || `Player ${player.player_id}`}</div>
                                <div style={{ fontSize: '12px', color: '#666' }}>{player.team} | {player.role || 'All-rounder'}</div>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                                <span style={{ fontWeight: 'bold' }}>{player.price} Cr</span>
                                <button 
                                    onClick={() => togglePlayerSelection(player)}
                                    style={{ padding: '5px 10px', cursor: 'pointer', backgroundColor: isSelected ? '#dc3545' : '#28a745', color: 'white', border: 'none', borderRadius: '4px' }}
                                >
                                    {isSelected ? 'Remove' : 'Add'}
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>

            <button 
                onClick={handleSubmitTeam} 
                disabled={saving || selectedPlayers.length !== MAX_PLAYERS}
                style={{ width: '100%', padding: '12px', backgroundColor: selectedPlayers.length === MAX_PLAYERS ? '#007bff' : '#ccc', color: 'white', border: 'none', borderRadius: '4px', fontSize: '16px', cursor: selectedPlayers.length === MAX_PLAYERS ? 'pointer' : 'not-allowed' }}
            >
                {saving ? 'Saving...' : 'Save Team'}
            </button>
        </div>
    );
};

export default TeamBuilderComponent;