import React, { useState, useEffect, useCallback } from 'react';
import './Toast.css';

const Toast = ({ message, type = 'info', duration = 3000, onClose }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);

  const handleClose = useCallback(() => {
    setIsLeaving(true);
    setTimeout(() => {
      setIsVisible(false);
      if (onClose) onClose();
    }, 300);
  }, [onClose]);

  useEffect(() => {
    if (message) {
      setIsVisible(true);
      setIsLeaving(false);
      const timer = setTimeout(handleClose, duration);
      return () => clearTimeout(timer);
    }
  }, [message, duration, handleClose]);

  if (!isVisible || !message) return null;

  const icons = {
    success: '✓',
    error: '✕',
    info: 'ℹ',
    warning: '⚠'
  };

  return (
    <div className={`toast-container ${isLeaving ? 'toast-leaving' : 'toast-entering'}`}>
      <div className={`toast toast-${type}`}>
        <span className="toast-icon">{icons[type] || icons.info}</span>
        <span className="toast-message">{message}</span>
        <button className="toast-close" onClick={handleClose}>×</button>
      </div>
    </div>
  );
};

// Custom hook for easy toast usage
export const useToast = () => {
  const [toast, setToast] = useState({ message: '', type: 'info', key: 0 });

  const showToast = (message, type = 'info') => {
    setToast({ message, type, key: Date.now() });
  };

  const hideToast = () => {
    setToast(prev => ({ ...prev, message: '' }));
  };

  const ToastComponent = toast.message ? (
    <Toast
      key={toast.key}
      message={toast.message}
      type={toast.type}
      onClose={hideToast}
    />
  ) : null;

  return { showToast, ToastComponent };
};

export default Toast;
