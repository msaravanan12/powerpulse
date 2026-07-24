import React, { useState, useEffect } from 'react';
import { Bolt, LogOut, ShieldAlert, Award, UserCheck, FlameKindling } from 'lucide-react';
import Login from './components/Login';
import Register from './components/Register';
import EmployeeDashboard from './components/EmployeeDashboard';
import ConsumerDashboard from './components/ConsumerDashboard';
import AdminDashboard from './components/AdminDashboard';

const API_BASE = 'http://localhost:5000/api';

function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [screen, setScreen] = useState('login'); // 'login' | 'register' | 'dashboard'
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check local storage for active session
    const storedToken = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');
    
    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(JSON.parse(storedUser));
      setScreen('dashboard');
    }
    setLoading(false);
  }, []);

  const handleLogin = (jwtToken, userData) => {
    localStorage.setItem('token', jwtToken);
    localStorage.setItem('user', JSON.stringify(userData));
    setToken(jwtToken);
    setUser(userData);
    setScreen('dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    setScreen('login');
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', height: '100vh', alignItems: 'center', justifyContent: 'center', backgroundColor: '#080c14' }}>
        <div className="loader"></div>
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* Navbar */}
      <nav className="navbar">
        <div className="brand" onClick={() => setScreen(user ? 'dashboard' : 'login')}>
          <Bolt className="brand-icon" />
          <span>PowerPulse</span>
        </div>
        
        {user ? (
          <div className="nav-links">
            <div className="nav-user">
              <span style={{ fontSize: '0.9rem', color: '#94a3b8' }}>
                Welcome, <strong>{user.name}</strong>
              </span>
              <span className={`user-badge badge-${user.role}`}>
                {user.role}
              </span>
            </div>
            <button className="btn btn-secondary" onClick={handleLogout} style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>
              <LogOut size={16} />
              Logout
            </button>
          </div>
        ) : (
          <div className="nav-links">
            {screen === 'login' ? (
              <button className="btn btn-secondary" onClick={() => setScreen('register')} style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>
                Register Consumer
              </button>
            ) : (
              <button className="btn btn-secondary" onClick={() => setScreen('login')} style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>
                Sign In
              </button>
            )}
          </div>
        )}
      </nav>

      {/* Main Content Area */}
      <main style={{ flex: 1 }}>
        {screen === 'login' && (
          <Login onLogin={handleLogin} apiBase={API_BASE} />
        )}
        
        {screen === 'register' && (
          <Register onRegisterSuccess={() => setScreen('login')} apiBase={API_BASE} />
        )}
        
        {screen === 'dashboard' && user && (
          <>
            {user.role === 'employee' && (
              <EmployeeDashboard user={user} token={token} apiBase={API_BASE} />
            )}
            {user.role === 'consumer' && (
              <ConsumerDashboard user={user} token={token} apiBase={API_BASE} />
            )}
            {user.role === 'admin' && (
              <AdminDashboard user={user} token={token} apiBase={API_BASE} />
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer style={{ textAlign: 'center', padding: '1.5rem', color: '#64748b', fontSize: '0.85rem', borderTop: '1px solid rgba(255, 255, 255, 0.05)', background: 'rgba(8, 12, 20, 0.4)' }}>
        PowerPulse © {new Date().getFullYear()} - Digital Electricity Board Billing & Auditing Solutions
      </footer>
    </div>
  );
}

export default App;
