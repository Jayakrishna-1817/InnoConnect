import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBuilding, faLightbulb, faHandshake } from '@fortawesome/free-solid-svg-icons';
import './OverviewScreen.css';

const OverviewScreen = () => {
  const navigate = useNavigate();

  return (
    <div className="overview-screen">
      <div className="overview-content">
        <div className="hero-section">
          <h1 className="app-title">InnoConnect</h1>
          <div className="logo-tagline">Innovation Platform</div>
          <p className="subtitle">Innovation Starts Here</p>
          <p className="description">
            Connect with innovative companies, share your ideas, and be part of the next big breakthrough.
          </p>
        </div>

        <div className="features">
          <div className="feature">
            <FontAwesomeIcon icon={faBuilding} className="feature-icon" />
            <div className="feature-number">01</div>
            <h3>For Companies</h3>
            <p>Post challenges and get innovative solutions from creative minds</p>
          </div>
          <div className="feature">
            <FontAwesomeIcon icon={faLightbulb} className="feature-icon" />
            <div className="feature-number">02</div>
            <h3>For Innovators</h3>
            <p>Browse opportunities and submit your groundbreaking ideas</p>
          </div>
          <div className="feature">
            <FontAwesomeIcon icon={faHandshake} className="feature-icon" />
            <div className="feature-number">03</div>
            <h3>Collaborate</h3>
            <p>Work together to bring innovations to life</p>
          </div>
        </div>

        <div className="action-buttons">
          <button className="btn btn-primary" onClick={() => navigate('/login')}>
            Login
          </button>
          <button className="btn btn-secondary" onClick={() => navigate('/register')}>
            Register
          </button>
        </div>

        <button className="btn btn-text" onClick={() => navigate('/posts')}>
          Continue as Guest
        </button>
      </div>
    </div>
  );
};

export default OverviewScreen;
