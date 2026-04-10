import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ApiService from '../services/apiService';
import AuthService from '../services/authService';
import { useToast } from '../components/Toast';
import './LoginScreen.css';

const LoginScreen = () => {
  const navigate = useNavigate();
  const { showToast, ToastComponent } = useToast();
  const [selectedRole, setSelectedRole] = useState('user');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [isOtpVerified, setIsOtpVerified] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      showToast('Please fill in all fields', 'error');
      return;
    }

    setIsLoading(true);
    try {
      const response = await ApiService.post('/api/auth/login', {
        email,
        password,
        role: selectedRole
      });

      if (response.data && response.data.token) {
        if (response.data.user.userType !== selectedRole) {
          showToast(
            `This account is registered as ${response.data.user.userType}. Please select '${response.data.user.userType}' role to login.`,
            'warning'
          );
          return;
        }

        await AuthService.saveToken(response.data.token);
        await AuthService.saveUserData(response.data.user);

        console.log('Login successful:', response.data.user);
        showToast('Login successful!', 'success');
        
        if (response.data.user.userType === 'admin') {
          setTimeout(() => navigate('/admin'), 500);
        } else {
          setTimeout(() => navigate('/posts'), 500);
        }
      }
    } catch (error) {
      console.error('Login error:', error);
      const message = error.response?.data?.message || 'Failed to connect to the server.';
      const status = error.response?.data?.status;
      
      if (error.response?.status === 403 && status === 'pending') {
        // Redirect to under-review page
        navigate('/under-review', { state: { status: 'pending' } });
      } else if (error.response?.status === 403 && status === 'rejected') {
        // Redirect to under-review page with rejection details
        navigate('/under-review', { 
          state: { status: 'rejected', reason: error.response?.data?.reason || message }
        });
      } else {
        showToast(message, 'error');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendOtp = async () => {
    if (!email) {
      showToast('Please enter your email', 'error');
      return;
    }

    setIsLoading(true);
    try {
      await ApiService.post('/api/auth/forgot-password', { email });
      setIsOtpSent(true);
      showToast('OTP sent to your email', 'success');
    } catch (error) {
      console.error('OTP send error:', error);
      showToast(error.response?.data?.message || 'Failed to send OTP', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otp) {
      showToast('Please enter OTP', 'error');
      return;
    }

    setIsLoading(true);
    try {
      await ApiService.post('/api/auth/verify-otp', { email, otp });
      setIsOtpVerified(true);
      showToast('OTP verified successfully', 'success');
    } catch (error) {
      console.error('OTP verify error:', error);
      showToast(error.response?.data?.message || 'Invalid OTP', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!newPassword) {
      showToast('Please enter new password', 'error');
      return;
    }

    setIsLoading(true);
    try {
      await ApiService.post('/api/auth/reset-password', {
        email,
        otp,
        newPassword
      });
      showToast('Password reset successful', 'success');
      setIsForgotPassword(false);
      setIsOtpSent(false);
      setIsOtpVerified(false);
      setOtp('');
      setNewPassword('');
    } catch (error) {
      console.error('Password reset error:', error);
      showToast(error.response?.data?.message || 'Failed to reset password', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-screen">
      {ToastComponent}
      <div className="login-container">
        <h1 className="login-title">
          {isForgotPassword ? 'Reset Password' : 'Login to InnoConnect'}
        </h1>

        {!isForgotPassword ? (
          <>
            <div className="role-selector">
              <label className="role-option">
                <input
                  type="radio"
                  value="user"
                  checked={selectedRole === 'user'}
                  onChange={(e) => setSelectedRole(e.target.value)}
                />
                <span>Innovator</span>
              </label>
              <label className="role-option">
                <input
                  type="radio"
                  value="company"
                  checked={selectedRole === 'company'}
                  onChange={(e) => setSelectedRole(e.target.value)}
                />
                <span>Company</span>
              </label>
            </div>

            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field"
            />

            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field"
            />

            <button
              onClick={handleLogin}
              disabled={isLoading}
              className="btn btn-primary"
            >
              {isLoading ? 'Loading...' : 'Login'}
            </button>

            <button
              onClick={() => setIsForgotPassword(true)}
              className="btn btn-text"
            >
              Forgot Password?
            </button>

            <div className="divider">
              <span>Don't have an account?</span>
            </div>

            <button
              onClick={() => navigate('/register')}
              className="btn btn-secondary"
            >
              Register
            </button>

            <button
              onClick={() => navigate('/admin-login')}
              className="btn btn-text"
              style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}
            >
              Admin Portal →
            </button>
          </>
        ) : (
          <>
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field"
              disabled={isOtpSent}
            />

            {!isOtpSent && (
              <button
                onClick={handleSendOtp}
                disabled={isLoading}
                className="btn btn-primary"
              >
                {isLoading ? 'Sending...' : 'Send OTP'}
              </button>
            )}

            {isOtpSent && !isOtpVerified && (
              <>
                <input
                  type="text"
                  placeholder="Enter OTP"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  className="input-field"
                />
                <button
                  onClick={handleVerifyOtp}
                  disabled={isLoading}
                  className="btn btn-primary"
                >
                  {isLoading ? 'Verifying...' : 'Verify OTP'}
                </button>
              </>
            )}

            {isOtpVerified && (
              <>
                <input
                  type="password"
                  placeholder="New Password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="input-field"
                />
                <button
                  onClick={handleResetPassword}
                  disabled={isLoading}
                  className="btn btn-primary"
                >
                  {isLoading ? 'Resetting...' : 'Reset Password'}
                </button>
              </>
            )}

            <button
              onClick={() => {
                setIsForgotPassword(false);
                setIsOtpSent(false);
                setIsOtpVerified(false);
              }}
              className="btn btn-text"
            >
              Back to Login
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default LoginScreen;
