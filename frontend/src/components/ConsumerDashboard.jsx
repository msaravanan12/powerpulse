import React, { useState, useEffect } from 'react';
import { CreditCard, History, AlertCircle, FileText, CheckCircle, Clock, PlusCircle } from 'lucide-react';

function ConsumerDashboard({ user, token, apiBase }) {
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'history' | 'complaints'
  const [bills, setBills] = useState([]);
  const [readings, setReadings] = useState([]);
  const [complaints, setComplaints] = useState([]);
  
  // Complaint Form
  const [description, setDescription] = useState('');
  
  // Feedback Messages
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
    setError('');
    try {
      // 1. Fetch bills
      const billsRes = await fetch(`${apiBase}/bills`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const billsData = await billsRes.json();
      if (billsRes.ok) setBills(billsData);

      // 2. Fetch readings
      const readingsRes = await fetch(`${apiBase}/readings`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const readingsData = await readingsRes.json();
      if (readingsRes.ok) setReadings(readingsData);

      // 3. Fetch complaints
      const complaintsRes = await fetch(`${apiBase}/complaints`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const complaintsData = await complaintsRes.json();
      if (complaintsRes.ok) setComplaints(complaintsData);

    } catch (err) {
      setError('Failed to fetch dashboard data. Please try again.');
    }
  };

  const handlePayBill = async (billId) => {
    setError('');
    setSuccess('');
    try {
      const response = await fetch(`${apiBase}/bills/${billId}/pay`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Payment processing failed');
      }

      setSuccess('Payment successful! Your account is updated.');
      
      // Update local state instead of full reload
      setBills(prevBills => 
        prevBills.map(b => b.id === billId ? { ...b, payment_status: 'Paid' } : b)
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const handleFileComplaint = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!description.trim()) {
      setError('Please input a complaint description');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${apiBase}/complaints`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ description })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to file complaint');
      }

      setSuccess('Complaint filed successfully. The support team has been notified.');
      setDescription('');
      
      // Append to local list
      setComplaints(prev => [data.complaint, ...prev]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Extract current month's bill (latest unpaid, or just latest bill)
  const currentBill = bills.find(b => b.payment_status === 'Unpaid') || bills[0];

  return (
    <div className="dashboard-container">
      {/* Header Cards */}
      <div className="dashboard-header">
        <div className="dashboard-title">
          <h1>Consumer Hub</h1>
          <p>Meter ID: <strong>{user.meter_id}</strong> | Registered Address: {user.address}</p>
        </div>
      </div>

      {error && (
        <div className="alert alert-error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="alert alert-success">
          <CheckCircle size={18} />
          <span>{success}</span>
        </div>
      )}

      {/* Tabs Menu */}
      <div className="tabs">
        <button 
          className={`tab ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => { setActiveTab('overview'); setError(''); setSuccess(''); }}
        >
          Overview & Current Bill
        </button>
        <button 
          className={`tab ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => { setActiveTab('history'); setError(''); setSuccess(''); }}
        >
          Billing & Reading Ledger
        </button>
        <button 
          className={`tab ${activeTab === 'complaints' ? 'active' : ''}`}
          onClick={() => { setActiveTab('complaints'); setError(''); setSuccess(''); }}
        >
          Complaints Desk ({complaints.length})
        </button>
      </div>

      {/* TAB CONTENT: OVERVIEW */}
      {activeTab === 'overview' && (
        <div>
          {currentBill ? (
            <div className="grid-2">
              {/* Bill Details */}
              <div className="glass-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
                  <div>
                    <span style={{ fontSize: '0.85rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Statement Date: {new Date(currentBill.generated_date).toLocaleDateString()}
                    </span>
                    <h2 style={{ fontSize: '1.75rem', fontWeight: 800, marginTop: '0.25rem' }}>
                      Current Month Invoice
                    </h2>
                  </div>
                  <span className={`status-pill ${currentBill.payment_status === 'Paid' ? 'status-paid' : 'status-unpaid'}`}>
                    {currentBill.payment_status}
                  </span>
                </div>

                <div className="stats-grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
                  <div style={{ padding: '1rem', background: 'rgba(255, 255, 255, 0.02)', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                    <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>TOTAL AMOUNT DUE</div>
                    <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#00e5ff', marginTop: '0.25rem' }}>
                      ₹{currentBill.total_amount.toFixed(2)}
                    </div>
                  </div>
                  
                  <div style={{ padding: '1rem', background: 'rgba(255, 255, 255, 0.02)', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                    <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>USAGE POWER CONSUMPTION</div>
                    <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#a855f7', marginTop: '0.25rem' }}>
                      {currentBill.usage_units} <span style={{ fontSize: '1rem' }}>kWh</span>
                    </div>
                  </div>
                </div>

                <div style={{ marginBottom: '1.5rem', fontSize: '0.9rem' }}>
                  <div style={{ fontWeight: 600, color: '#94a3b8', marginBottom: '0.5rem' }}>Payment Deadline:</div>
                  <div style={{ color: currentBill.payment_status === 'Unpaid' ? '#f43f5e' : '#10b981', fontWeight: 700 }}>
                    {new Date(currentBill.due_date).toLocaleDateString()}
                  </div>
                </div>

                {currentBill.payment_status === 'Unpaid' && (
                  <button className="btn btn-primary" onClick={() => handlePayBill(currentBill.id)}>
                    <CreditCard size={18} />
                    Pay Bill Instantly (Simulated)
                  </button>
                )}
              </div>

              {/* Tariff & Slab breakdown details */}
              <div className="glass-card">
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '1rem' }}>
                  Active Slab Tariff Applied
                </h3>
                <p style={{ color: '#94a3b8', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
                  Calculated based on standard state electricity board slab schedules:
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem', background: 'rgba(255, 255, 255, 0.02)', borderRadius: '6px' }}>
                    <span>0 - 100 Units</span>
                    <strong>₹5.00 / Unit</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem', background: 'rgba(255, 255, 255, 0.02)', borderRadius: '6px' }}>
                    <span>101 - 200 Units</span>
                    <strong>₹7.00 / Unit</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem', background: 'rgba(255, 255, 255, 0.02)', borderRadius: '6px' }}>
                    <span>201+ Units</span>
                    <strong>₹10.00 / Unit</strong>
                  </div>
                </div>

                <h4 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.5rem', color: '#00e5ff' }}>
                  Your Slab Consumption Details:
                </h4>
                {currentBill.breakdown && currentBill.breakdown.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.9rem' }}>
                    {currentBill.breakdown.map((item, idx) => (
                      <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255, 255, 255, 0.05)', paddingBottom: '0.25rem' }}>
                        <span style={{ color: '#94a3b8' }}>{item.slab} ({item.units} units × ₹{item.rate})</span>
                        <span>₹{item.cost.toFixed(2)}</span>
                      </div>
                    ))}
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, marginTop: '0.5rem', fontSize: '0.95rem' }}>
                      <span>Calculated Gross:</span>
                      <span>₹{currentBill.total_amount.toFixed(2)}</span>
                    </div>
                  </div>
                ) : (
                  <div style={{ color: '#64748b', fontStyle: 'italic', fontSize: '0.85rem' }}>
                    No breakdown available (Usage is 0 units).
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="glass-card" style={{ textAlign: 'center', padding: '3rem' }}>
              <FileText size={48} style={{ color: '#64748b', marginBottom: '1rem' }} />
              <h3>No Invoices Found</h3>
              <p style={{ color: '#94a3b8', fontSize: '0.9rem', marginTop: '0.5rem' }}>
                Your meter reading hasn't been uploaded by an EB employee yet.
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT: HISTORY */}
      {activeTab === 'history' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {/* Bills 12-Month Table */}
          <div className="glass-card">
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <History size={20} style={{ color: '#00e5ff' }} />
              12-Month Billing Ledger
            </h2>

            {bills.length === 0 ? (
              <p style={{ color: '#64748b', fontSize: '0.9rem' }}>No historical bills found.</p>
            ) : (
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Month</th>
                      <th>Usage Units</th>
                      <th>Avg Rate</th>
                      <th>Total Amount</th>
                      <th>Due Date</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bills.map(b => (
                      <tr key={b.id}>
                        <td>
                          {new Date(b.generated_date).toLocaleString('default', { month: 'long', year: 'numeric' })}
                        </td>
                        <td>{b.usage_units} kWh</td>
                        <td>₹{b.tariff_rate}/unit</td>
                        <td style={{ fontWeight: 700 }}>₹{b.total_amount.toFixed(2)}</td>
                        <td>{new Date(b.due_date).toLocaleDateString()}</td>
                        <td>
                          <span className={`status-pill ${b.payment_status === 'Paid' ? 'status-paid' : 'status-unpaid'}`}>
                            {b.payment_status}
                          </span>
                        </td>
                        <td>
                          {b.payment_status === 'Unpaid' ? (
                            <button className="btn btn-primary" onClick={() => handlePayBill(b.id)} style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem', width: 'auto' }}>
                              Pay Now
                            </button>
                          ) : (
                            <span style={{ color: '#10b981', fontSize: '0.85rem', fontWeight: 600 }}>Settled</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Meter Readings Logs */}
          <div className="glass-card">
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <FileText size={20} style={{ color: '#a855f7' }} />
              Meter Reading Logs
            </h2>

            {readings.length === 0 ? (
              <p style={{ color: '#64748b', fontSize: '0.9rem' }}>No historical readings found.</p>
            ) : (
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Submission Date</th>
                      <th>Meter Reading Value</th>
                      <th>OCR Confidence</th>
                      <th>Auditor Employee</th>
                    </tr>
                  </thead>
                  <tbody>
                    {readings.map(r => (
                      <tr key={r.id}>
                        <td>{new Date(r.submission_date).toLocaleString()}</td>
                        <td style={{ fontWeight: 700 }}>{r.reading_value} kWh</td>
                        <td>{r.ocr_confidence_score}%</td>
                        <td>{r.employee_id ? r.employee_id.name : 'System Automated'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB CONTENT: COMPLAINTS */}
      {activeTab === 'complaints' && (
        <div className="grid-2">
          {/* File Complaint Form */}
          <div className="glass-card">
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <PlusCircle size={20} style={{ color: '#00e5ff' }} />
              File Support Complaint
            </h2>
            
            <form onSubmit={handleFileComplaint}>
              <div className="form-group">
                <label htmlFor="complaintDescription">Describe Connection / Billing Issue</label>
                <textarea
                  id="complaintDescription"
                  className="form-input"
                  placeholder="Provide detailed description of the billing discrepancy, power outages, or meter fault issues..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  style={{ minHeight: '120px', resize: 'vertical' }}
                  required
                />
              </div>

              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? <div className="loader" style={{ width: '18px', height: '18px' }}></div> : 'Submit Support Ticket'}
              </button>
            </form>
          </div>

          {/* Past Complaints List */}
          <div className="glass-card">
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <History size={20} style={{ color: '#a855f7' }} />
              Support History & Status
            </h2>

            {complaints.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b', fontStyle: 'italic', fontSize: '0.9rem' }}>
                No active or closed complaints filed.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '400px', overflowY: 'auto', paddingRight: '0.25rem' }}>
                {complaints.map(c => (
                  <div 
                    key={c.id} 
                    style={{ padding: '1rem', background: 'rgba(255, 255, 255, 0.02)', borderRadius: '10px', border: '1px solid var(--border-color)' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                      <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                        Filed: {new Date(c.created_date).toLocaleString()}
                      </span>
                      <span className={`status-pill ${c.status === 'Resolved' ? 'status-resolved' : 'status-open'}`}>
                        {c.status === 'Resolved' ? <CheckCircle size={10} /> : <Clock size={10} />}
                        {c.status}
                      </span>
                    </div>
                    
                    <p style={{ fontSize: '0.9rem', color: '#f8fafc', whiteSpace: 'pre-wrap' }}>
                      {c.description}
                    </p>

                    {c.status === 'Resolved' && c.resolution_date && (
                      <div style={{ marginTop: '0.75rem', padding: '0.5rem 0.75rem', background: 'rgba(16, 185, 129, 0.05)', borderRadius: '6px', fontSize: '0.8rem', border: '1px solid rgba(16, 185, 129, 0.1)', color: '#10b981' }}>
                        <strong>Resolved Date:</strong> {new Date(c.resolution_date).toLocaleString()}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default ConsumerDashboard;
