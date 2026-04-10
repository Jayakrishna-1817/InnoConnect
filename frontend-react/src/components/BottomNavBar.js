import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHome, faUser, faRightFromBracket } from '@fortawesome/free-solid-svg-icons';
import './BottomNavBar.css';

const BottomNavBar = ({ currentIndex, onNavigate }) => {
  const navItems = [
    { icon: faHome, label: 'Home', index: 0 },
    { icon: faUser, label: 'Profile', index: 1 },
    { icon: faRightFromBracket, label: 'Logout', index: 2 }
  ];

  return (
    <div className="bottom-nav-bar">
      {navItems.map((item) => (
        <button
          key={item.index}
          className={`nav-item ${currentIndex === item.index ? 'active' : ''}`}
          onClick={() => onNavigate(item.index)}
        >
          <FontAwesomeIcon icon={item.icon} className="nav-icon" />
          <span className="nav-label">{item.label}</span>
        </button>
      ))}
    </div>
  );
};

export default BottomNavBar;
