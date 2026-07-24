import React, { useState } from 'react';
import { Mail, Lock, ShieldAlert, CheckCircle, Info } from 'lucide-react';

function Login({ onLogin, apiBase }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${apiBase}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Login failed');
      }

      onLogin(data.token, data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '450px', margin: '4rem auto', padding: '0 1.5rem' }}>
      <div className="glass-card">
        <h2 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '0.5rem', textAlign: 'center' }}>
          Portal Sign In
        </h2>
        <p style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '1.5rem', textAlign: 'center' }}>
          Access your PowerPulse billing workspace
        </p>

        {error && (
          <div className="alert alert-error">
            <ShieldAlert size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <div style={{ position: 'relative' }}>
              <Mail size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
              <input
                id="email"
                type="email"
                className="form-input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{ paddingLeft: '2.5rem' }}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <div style={{ position: 'relative' }}>
              <Lock size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
              <input
                id="password"
                type="password"
                className="form-input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ paddingLeft: '2.5rem' }}
                required
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading} style={{ marginTop: '0.5rem' }}>
            {loading ? <div className="loader" style={{ width: '18px', height: '18px' }}></div> : 'Sign In'}
          </button>
        </form>

        {/* Demo Credentials Box */}
        <div style={{ marginTop: '2rem', padding: '1rem', background: 'rgba(255, 255, 255, 0.02)', border: '1px solid rgba(255, 255, 255, 0.05)', borderRadius: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', fontWeight: 600, color: '#00e5ff', marginBottom: '0.5rem' }}>
            <Info size={16} />
            <span>Developer Sandbox Demo Accounts:</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.8rem', color: '#94a3b8' }}>
            <div>
              <span style={{ color: '#a855f7', fontWeight: 600 }}>EB Employee:</span> 
              <br />email: <code>employee@powerpulse.com</code> / pass: <code>employee123</code>
            </div>
            <hr style={{ borderColor: 'rgba(255, 255, 255, 0.05)' }} />
            <div>
              <span style={{ color: '#00e5ff', fontWeight: 600 }}>Consumer:</span> 
              <br />email: <code>consumer@powerpulse.com</code> / pass: <code>consumer123</code>
            </div>
            <hr style={{ borderColor: 'rgba(255, 255, 255, 0.05)' }} />
            <div>
              <span style={{ color: '#10b981', fontWeight: 600 }}>Admin:</span> 
              <br />email: <code>admin@powerpulse.com</code> / pass: <code>admin123</code>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
