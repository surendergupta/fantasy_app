import React, { useState, useEffect } from 'react';

const UserDashboardComponent = ({ token, user }) => {
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchTransactions = async () => {
            if (!token) return;
            
            setLoading(true);
            try {
                const response = await fetch('http://localhost:3000/api/payments/transactions', {
                    headers: {
                        'Authorization': `Bearer ${token}` // Protect the route
                    }
                });
                
                if (!response.ok) {
                    throw new Error('Failed to fetch transaction history');
                }
                
                const data = await response.json();
                setTransactions(data.transactions);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchTransactions();
    }, [token]);

    if (!user) {
        return <div style={{ padding: '20px', color: '#666' }}>Please log in to view your dashboard.</div>;
    }

    return (
        <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto', fontFamily: 'sans-serif' }}>
            <h2 style={{ borderBottom: '2px solid #eee', paddingBottom: '10px' }}>User Dashboard</h2>
            
            <div style={{ backgroundColor: '#eef6fc', padding: '20px', borderRadius: '8px', marginBottom: '20px', border: '1px solid #b8daff' }}>
                <h3 style={{ margin: '0 0 10px 0', color: '#004085' }}>Wallet Balance</h3>
                <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#0056b3' }}>
                    ₹{user.wallet_balance || '0.00'}
                </div>
            </div>

            <div style={{ backgroundColor: '#fff', padding: '20px', borderRadius: '8px', border: '1px solid #ccc' }}>
                <h3 style={{ marginTop: 0 }}>Transaction History</h3>
                {loading ? (
                    <p style={{ color: '#666' }}>Loading transactions...</p>
                ) : error ? (
                    <p style={{ color: 'red' }}>Error: {error}</p>
                ) : transactions.length === 0 ? (
                    <p style={{ color: '#666' }}>No transactions found.</p>
                ) : (
                    <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '10px' }}>
                        <thead>
                            <tr style={{ backgroundColor: '#f8f9fa', textAlign: 'left' }}>
                                <th style={{ padding: '12px', borderBottom: '2px solid #dee2e6' }}>Date</th>
                                <th style={{ padding: '12px', borderBottom: '2px solid #dee2e6' }}>Type</th>
                                <th style={{ padding: '12px', borderBottom: '2px solid #dee2e6' }}>Amount</th>
                                <th style={{ padding: '12px', borderBottom: '2px solid #dee2e6' }}>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {transactions.map(tx => (
                                <tr key={tx.transaction_id}>
                                    <td style={{ padding: '12px', borderBottom: '1px solid #eee', color: '#555' }}>
                                        {new Date(tx.created_at).toLocaleString()}
                                    </td>
                                    <td style={{ padding: '12px', borderBottom: '1px solid #eee', textTransform: 'capitalize', fontWeight: 'bold' }}>
                                        {tx.type}
                                    </td>
                                    <td style={{ padding: '12px', borderBottom: '1px solid #eee', fontWeight: 'bold', color: tx.type === 'deposit' ? '#28a745' : '#dc3545' }}>
                                        {tx.type === 'deposit' ? '+' : '-'} ₹{tx.amount}
                                    </td>
                                    <td style={{ padding: '12px', borderBottom: '1px solid #eee', textTransform: 'capitalize' }}>
                                        <span style={{ backgroundColor: tx.status === 'completed' ? '#d4edda' : '#fff3cd', color: tx.status === 'completed' ? '#155724' : '#856404', padding: '4px 8px', borderRadius: '4px', fontSize: '12px' }}>
                                            {tx.status}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
};

export default UserDashboardComponent;