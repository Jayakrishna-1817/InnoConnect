import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import './UnderReview.css';

const UnderReview = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [dots, setDots] = useState('');

  // Animate the waiting dots
  useEffect(() => {
    const interval = setInterval(() => {
      setDots(prev => prev.length >= 3 ? '' : prev + '.');
    }, 600);
    return () => clearInterval(interval);
  }, []);

  // Get company info passed from registration or login
  const companyName = location.state?.companyName || 'Your company';
  const isRejected = location.state?.status === 'rejected';
  const rejectionReason = location.state?.reason || 'No reason provided.';

  return (
    <div className="under-review-page">
      <div className="review-card">
        <div className="review-glow" />

        {isRejected ? (
          <>
            <div className="review-icon rejected-icon">❌</div>
            <h1 className="review-title rejected">Registration Rejected</h1>
            <p className="review-subtitle">
              Unfortunately, <strong>{companyName}</strong>'s registration was not approved.
            </p>
            <div className="rejection-reason-box">
              <h4>Reason from Admin:</h4>
              <p>{rejectionReason}</p>
            </div>
            <p className="review-note">
              If you believe this is a mistake, please contact us or try registering again.
            </p>
            <button onClick={() => navigate('/register')} className="review-action-btn">
              Register Again
            </button>
          </>
        ) : (
          <>
            <div className="review-icon">⏳</div>
            <h1 className="review-title">Under Review{dots}</h1>
            <p className="review-subtitle">
              <strong>{companyName}</strong> has been registered successfully!
            </p>

            <div className="review-steps">
              <div className="step done">
                <div className="step-icon">✅</div>
                <div className="step-text">
                  <strong>Registration Submitted</strong>
                  <span>Your details have been received</span>
                </div>
              </div>
              <div className="step-connector" />
              <div className="step active">
                <div className="step-icon pulse">👀</div>
                <div className="step-text">
                  <strong>Admin Review</strong>
                  <span>Our team is reviewing your profile</span>
                </div>
              </div>
              <div className="step-connector" />
              <div className="step pending">
                <div className="step-icon">🚀</div>
                <div className="step-text">
                  <strong>Access Granted</strong>
                  <span>You can login after approval</span>
                </div>
              </div>
            </div>

            <p className="review-note">
              Once approved, you'll be able to login with your registered email and password.
            </p>

            <button onClick={() => navigate('/login')} className="review-action-btn secondary">
              Back to Login
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default UnderReview;
