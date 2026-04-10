import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './SplashScreen.css';

const SplashScreen = () => {
  const navigate = useNavigate();
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    setAnimate(true);
    const timer = setTimeout(() => {
      navigate('/overview');
    }, 3000);

    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div className="splash-screen">
      <div className={`logo-container ${animate ? 'animate' : ''}`}>
        <div className="glow"></div>
        <div className="logo">
          <h1>InnoConnect</h1>
          <div className="logo-subtitle">Innovation Platform</div>
        </div>
      </div>
      <div className={`tagline ${animate ? 'fade-in' : ''}`}>
        <p>Connect • Innovate • Grow</p>
      </div>
    </div>
  );
};

export default SplashScreen;
