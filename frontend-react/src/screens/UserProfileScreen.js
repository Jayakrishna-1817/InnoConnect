import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUser, faBuilding, faEnvelope, faPhone, faLocationDot, faArrowLeft, faRightFromBracket, faTrophy } from '@fortawesome/free-solid-svg-icons';
import AuthService from '../services/authService';
import ApiService from '../services/apiService';
import './UserProfileScreen.css';

const UserProfileScreen = () => {
  const navigate = useNavigate();
  const [userData, setUserData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      // Check if user is logged in
      const isLoggedIn = await AuthService.isLoggedIn();
      if (!isLoggedIn) {
        navigate('/login');
        return;
      }

      // Fetch fresh profile data from server
      const response = await ApiService.getProfile();
      if (response.status === 200) {
        const profileData = response.data;
        setUserData(profileData);
        
        // Update localStorage with fresh data
        await AuthService.saveUserData(profileData);
      }
    } catch (error) {
      console.error('Error loading user data:', error);
      navigate('/login');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    await AuthService.logout();
    navigate('/overview');
  };

  if (isLoading) {
    return <div className="loading">Loading...</div>;
  }

  if (!userData) {
    return null;
  }

  return (
    <div className="profile-screen">
      <div className="profile-header">
        <button className="back-btn" onClick={() => navigate('/posts')}>
          <FontAwesomeIcon icon={faArrowLeft} /> Back
        </button>
        <h1>Profile</h1>
      </div>

      <div className="profile-container">
        <div className="profile-card">
          <div className="profile-avatar">
            {userData.userType === 'company' ? (
              <FontAwesomeIcon icon={faBuilding} />
            ) : (
              <FontAwesomeIcon icon={faUser} />
            )}
          </div>

          <div className="profile-info">
            <div className="info-row">
              <FontAwesomeIcon icon={userData.userType === 'company' ? faBuilding : faUser} className="info-icon" />
              <span className="info-label">Type:</span>
              <span className="info-value">
                {userData.userType === 'company' ? 'Company' : 'Innovator'}
              </span>
            </div>

            <div className="info-row">
              <FontAwesomeIcon icon={userData.userType === 'company' ? faBuilding : faUser} className="info-icon" />
              <span className="info-label">Name:</span>
              <span className="info-value">
                {userData.name || userData.companyName || 'N/A'}
              </span>
            </div>

            <div className="info-row">
              <FontAwesomeIcon icon={faEnvelope} className="info-icon" />
              <span className="info-label">Email:</span>
              <span className="info-value">{userData.email}</span>
            </div>

            <div className="info-row">
              <FontAwesomeIcon icon={faPhone} className="info-icon" />
              <span className="info-label">Phone:</span>
              <span className="info-value">{userData.phone || 'N/A'}</span>
            </div>

            <div className="info-row">
              <FontAwesomeIcon icon={faLocationDot} className="info-icon" />
              <span className="info-label">Address:</span>
              <span className="info-value">{userData.address || userData.companyAddress || 'N/A'}</span>
            </div>
          </div>

          {userData.userType === 'user' && (
            <div className="achievements-section">
              <h3><FontAwesomeIcon icon={faTrophy} /> Achievements</h3>
              <div className="achievement-cards">
                <div className="achievement-card gold">
                  <div className="achievement-icon">🥇</div>
                  <div className="achievement-label">1st Place</div>
                  <div className="achievement-count">{userData.winCounts?.first || 0}</div>
                </div>
                <div className="achievement-card silver">
                  <div className="achievement-icon">🥈</div>
                  <div className="achievement-label">2nd Place</div>
                  <div className="achievement-count">{userData.winCounts?.second || 0}</div>
                </div>
                <div className="achievement-card bronze">
                  <div className="achievement-icon">🥉</div>
                  <div className="achievement-label">3rd Place</div>
                  <div className="achievement-count">{userData.winCounts?.third || 0}</div>
                </div>
              </div>
              <div className="total-wins">
                Total Wins: {(userData.winCounts?.first || 0) + (userData.winCounts?.second || 0) + (userData.winCounts?.third || 0)}
              </div>
            </div>
          )}

          <button className="logout-btn" onClick={handleLogout}>
            <FontAwesomeIcon icon={faRightFromBracket} /> Logout
          </button>
        </div>
      </div>
    </div>
  );
};

export default UserProfileScreen;
