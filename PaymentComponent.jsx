import React, { useState } from 'react';

const PaymentComponent = ({ token, onBalanceUpdate }) => {
    const [amount, setAmount] = useState('');
    const [actionType, setActionType] = useState('deposit');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [successMsg, setSuccessMsg] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setSuccessMsg('');

        const numAmount = parseFloat(amount);
        if (isNaN(numAmount) || numAmount <= 0) {
            setError('Please enter a valid positive amount.');
            return;
        }

        setLoading(true);
        try {
            const endpoint = actionType === 'deposit' ? '/api/payments/deposit' : '/api/payments/withdraw';
            const response = await fetch(`http://localhost:3000${endpoint}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}` // Protect the route
                },
                body: JSON.stringify({ amount: numAmount })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || `Failed to process ${actionType}`);
            }

            setSuccessMsg(data.message);
            setAmount('');
            
            // Pass the updated balance back to the parent component
            if (onBalanceUpdate) {
                onBalanceUpdate(data.balance);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    if (!token) return null;

    return (
        <div style={{ padding: '20px', maxWidth: '400px', margin: '0 auto', border: '1px solid #ccc', borderRadius: '8px', backgroundColor: '#fff' }}>
            <h3 style={{ marginTop: 0 }}>Manage Wallet</h3>
            
            <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
                <button 
                    onClick={() => { setActionType('deposit'); setError(null); setSuccessMsg(''); }}
                    style={{ flex: 1, padding: '10px', backgroundColor: actionType === 'deposit' ? '#28a745' : '#e9ecef', color: actionType === 'deposit' ? 'white' : '#333', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
                >
                    Deposit
                </button>
                <button 
                    onClick={() => { setActionType('withdraw'); setError(null); setSuccessMsg(''); }}
                    style={{ flex: 1, padding: '10px', backgroundColor: actionType === 'withdraw' ? '#dc3545' : '#e9ecef', color: actionType === 'withdraw' ? 'white' : '#333', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
                >
                    Withdraw
                </button>
            </div>

            {error && <div style={{ color: 'red', marginBottom: '10px', padding: '10px', backgroundColor: '#ffe6e6', borderRadius: '4px' }}>{error}</div>}
            {successMsg && <div style={{ color: 'green', marginBottom: '10px', padding: '10px', backgroundColor: '#e6ffe6', borderRadius: '4px' }}>{successMsg}</div>}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                <div>
                    <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Amount (₹):</label>
                    <input 
                        type="number" 
                        step="0.01"
                        min="1"
                        value={amount} 
                        onChange={(e) => setAmount(e.target.value)} 
                        required 
                        placeholder="Enter amount"
                        style={{ width: '100%', padding: '8px', boxSizing: 'border-box', borderRadius: '4px', border: '1px solid #ccc' }}
                    />
                </div>
                <button type="submit" disabled={loading || !amount} style={{ padding: '12px', backgroundColor: '#007bff', color: 'white', border: 'none', borderRadius: '4px', cursor: (loading || !amount) ? 'not-allowed' : 'pointer', fontWeight: 'bold', fontSize: '16px' }}>
                    {loading ? 'Processing...' : (actionType === 'deposit' ? 'Add Funds' : 'Withdraw Funds')}
                </button>
            </form>
        </div>
    );
};

export default PaymentComponent;