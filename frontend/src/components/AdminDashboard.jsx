import React, { useState, useEffect } from 'react';
import { Users, AlertCircle, CheckCircle, Clock, ShieldAlert, Sparkles, UserCheck } from 'lucide-react';

function AdminDashboard({ user, token, apiBase }) {
  const [activeTab, setActiveTab] = useState('consumers'); // 'consumers' | 'complaints'
  const [consumers, setConsumers] = useState([]);
  const [complaints, setComplaints] = useState([]);
  
  // Feedback Messages
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    setError('');
    try {
      // 1. Fetch consumers
      const consumersRes = await fetch(`${apiBase}/consumers`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const consumersData = await consumersRes.json();
      if (consumersRes.ok) setConsumers(consumersData);

      // 2. Fetch complaints
      const complaintsRes = await fetch(`${apiBase}/complaints`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const complaintsData = await complaintsRes.json();
      if (complaintsRes.ok) setComplaints(complaintsData);

    } catch (err) {
      setError('Failed to retrieve administrative data.');
    }
  };

  const handleResolveComplaint = async (complaintId) => {
    setError('');
    setSuccess('');
    try {
      const response = await fetch(`${apiBase}/complaints/${complaintId}/resolve`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to resolve complaint');
      }

      setSuccess('Complaint resolved successfully!');
      
      // Update local state
      setComplaints(prev => 
        prev.map(c => c.id === complaintId ? { ...c, status: 'Resolved', resolution_date: data.complaint.resolution_date } : c)
      );
    } catch (err) {
      setError(err.message);
    }
  };

  // Stats calculation
  const totalConsumers = consumers.length;
  const totalTickets = complaints.length;
  const openTickets = complaints.filter(c => c.status === 'Open').length;
  const resolvedTickets = complaints.filter(c => c.status === 'Resolved').length;

  return (
    <div className="dashboard-container">
      {/* Header */}
      <div className="dashboard-header">
        <div className="dashboard-title">
          <h1>Admin Command Center</h1>
          <p>Global consumer grid management and support resolution</p>
        </div>
      </div>

      {error && (
        <div className="alert alert-error">
          <ShieldAlert size={18} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="alert alert-success">
          <CheckCircle size={18} />
          <span>{success}</span>
        </div>
      )}

      {/* Stats Board */}
      <div className="stats-grid">
        <div className="glass-card stat-card">
          <div className="stat-icon cyan">
            <Users size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-label">Total Consumers</span>
            <span className="stat-value">{totalConsumers}</span>
          </div>
        </div>

        <div className="glass-card stat-card">
          <div className="stat-icon purple">
            <AlertCircle size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-label">Support Tickets</span>
            <span className="stat-value">{totalTickets}</span>
          </div>
        </div>

        <div className="glass-card stat-card">
          <div className="stat-icon rose">
            <Clock size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-label">Open Tickets</span>
            <span className="stat-value">{openTickets}</span>
          </div>
        </div>

        <div className="glass-card stat-card">
          <div className="stat-icon green">
            <CheckCircle size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-label">Resolved Tickets</span>
            <span className="stat-value">{resolvedTickets}</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        <button 
          className={`tab ${activeTab === 'consumers' ? 'active' : ''}`}
          onClick={() => { setActiveTab('consumers'); setError(''); setSuccess(''); }}
        >
          Consumer Registry
        </button>
        <button 
          className={`tab ${activeTab === 'complaints' ? 'active' : ''}`}
          onClick={() => { setActiveTab('complaints'); setError(''); setSuccess(''); }}
        >
          Resolution Board ({openTickets} Open)
        </button>
      </div>

      {/* TAB CONTENT: CONSUMER REGISTRY */}
      {activeTab === 'consumers' && (
        <div className="glass-card">
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Users size={20} style={{ color: '#00e5ff' }} />
            Active Consumer Database
          </h2>

          {consumers.length === 0 ? (
            <p style={{ color: '#64748b', fontSize: '0.9rem', fontStyle: 'italic' }}>No consumers registered in database.</p>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Consumer Name</th>
                    <th>Email Address</th>
                    <th>Connection Meter ID</th>
                    <th>Phone</th>
                    <th>Service Address</th>
                    <th>Registration Date</th>
                  </tr>
                </thead>
                <tbody>
                  {consumers.map(c => (
                    <tr key={c.id}>
                      <td style={{ fontWeight: 700 }}>{c.name}</td>
                      <td>{c.email}</td>
                      <td>
                        <span style={{ color: '#00e5ff', fontFamily: 'monospace', fontWeight: 600 }}>{c.meter_id}</span>
                      </td>
                      <td>{c.phone}</td>
                      <td style={{ fontSize: '0.85rem', color: '#94a3b8' }}>{c.address}</td>
                      <td>{new Date(c.created_date).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT: COMPLAINTS BOARD */}
      {activeTab === 'complaints' && (
        <div className="glass-card">
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertCircle size={20} style={{ color: '#a855f7' }} />
            Complaint Resolution Desk
          </h2>

          {complaints.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b', fontStyle: 'italic', fontSize: '0.9rem' }}>
              No complaints filed yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {complaints.map(c => (
                <div 
                  key={c.id} 
                  style={{ padding: '1.25rem', background: 'rgba(255, 255, 255, 0.02)', borderRadius: '12px', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <h4 style={{ fontSize: '1rem', fontWeight: 700, color: '#f8fafc' }}>
                        {c.consumer_id ? c.consumer_id.name : 'Unknown Consumer'}{' '}
                        <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 400 }}>
                          (Meter: {c.consumer_id ? c.consumer_id.meter_id : 'N/A'})
                        </span>
                      </h4>
                      <div style={{ display: 'flex', gap: '1rem', fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.25rem' }}>
                        <span>Email: {c.consumer_id ? c.consumer_id.email : 'N/A'}</span>
                        <span>Phone: {c.consumer_id ? c.consumer_id.phone : 'N/A'}</span>
                        <span>Filed: {new Date(c.created_date).toLocaleString()}</span>
                      </div>
                    </div>

                    <span className={`status-pill ${c.status === 'Resolved' ? 'status-resolved' : 'status-open'}`}>
                      {c.status === 'Resolved' ? <CheckCircle size={12} /> : <Clock size={12} />}
                      {c.status}
                    </span>
                  </div>

                  <div style={{ background: 'rgba(0, 0, 0, 0.2)', padding: '1rem', borderRadius: '8px', borderLeft: '3px solid var(--color-cyan)', fontSize: '0.95rem', color: '#f8fafc', whiteSpace: 'pre-wrap' }}>
                    {c.description}
                  </div>

                  {c.status === 'Open' ? (
                    <button className="btn btn-success" onClick={() => handleResolveComplaint(c.id)} style={{ width: 'auto', alignSelf: 'flex-end', padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
                      <UserCheck size={16} />
                      Mark as Resolved
                    </button>
                  ) : (
                    c.resolution_date && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: '#10b981', background: 'rgba(16, 185, 129, 0.05)', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid rgba(16, 185, 129, 0.1)' }}>
                        <span><strong>Resolution Log:</strong> Solved and closed.</span>
                        <span>Closed: {new Date(c.resolution_date).toLocaleString()}</span>
                      </div>
                    )
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default AdminDashboard;
