import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ApiService from '../services/apiService';
import AuthService from '../services/authService';
import { useToast } from '../components/Toast';
import './AdminLogin.css';

const AdminLogin = () => {
  const navigate = useNavigate();
  const { showToast, ToastComponent } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      showToast('Please enter email and password', 'error');
      return;
    }

    setIsLoading(true);
    try {
      const response = await ApiService.post('/api/auth/login', {
        email,
        password,
        role: 'admin'
      });

      if (response.data && response.data.token) {
        await AuthService.saveToken(response.data.token);
        await AuthService.saveUserData(response.data.user);
        showToast('Welcome, Administrator!', 'success');
        setTimeout(() => navigate('/admin'), 500);
      }
    } catch (error) {
      console.error('Admin login error:', error);
      showToast(error.response?.data?.message || 'Invalid admin credentials', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleLogin();
  };

  return (
    <div className="admin-login-page">
      {ToastComponent}
      <div className="admin-login-card">
        <div className="admin-login-glow" />

        <div className="admin-logo">
          <div className="admin-logo-icon">⚙️</div>
        </div>

        <h1 className="admin-login-title">Admin Portal</h1>
        <p className="admin-login-subtitle">InnoConnect Administration</p>

        <div className="admin-form">
          <div className="admin-input-group">
            <label>Admin Email</label>
            <input
              id="admin-email"
              type="email"
              placeholder="admin@innoconnect.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={handleKeyDown}
              autoComplete="username"
            />
          </div>

          <div className="admin-input-group">
            <label>Password</label>
            <input
              id="admin-password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={handleKeyDown}
              autoComplete="current-password"
            />
          </div>

          <button
            id="admin-login-btn"
            onClick={handleLogin}
            disabled={isLoading}
            className="admin-login-btn"
          >
            {isLoading ? (
              <span className="admin-btn-loading">Authenticating...</span>
            ) : (
              'Sign In as Admin'
            )}
          </button>
        </div>

        <button onClick={() => navigate('/login')} className="admin-back-link">
          ← Back to main login
        </button>
      </div>
    </div>
  );
};

export default AdminLogin;
