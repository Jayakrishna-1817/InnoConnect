import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheck, faTimes, faBuilding, faEnvelope, faPhone, faMapMarkerAlt, faSignOutAlt } from '@fortawesome/free-solid-svg-icons';
import ApiService from '../services/apiService';
import AuthService from '../services/authService';
import { useToast } from '../components/Toast';
import './AdminDashboard.css';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { showToast, ToastComponent } = useToast();
  const [pendingCompanies, setPendingCompanies] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  useEffect(() => {
    const checkAdmin = async () => {
      const user = await AuthService.getUserData();
      if (!user || user.userType !== 'admin') {
        navigate('/login');
        return;
      }
      fetchPendingCompanies();
    };

    checkAdmin();
  }, [navigate]);

  const fetchPendingCompanies = async () => {
    setIsLoading(true);
    try {
      const response = await ApiService.get('/api/admin/companies?status=pending');
      setPendingCompanies(response.data);
    } catch (error) {
      console.error('Error fetching companies:', error);
      showToast('Failed to load pending companies', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleApprove = async (id) => {
    try {
      await ApiService.patch(`/api/admin/company/${id}/status`, { status: 'approved' });
      showToast('Company approved successfully', 'success');
      setPendingCompanies(pendingCompanies.filter(c => c._id !== id));
    } catch (error) {
      showToast('Failed to approve company', 'error');
    }
  };

  const handleReject = async (id) => {
    if (!rejectReason) {
      showToast('Please provide a reason for rejection', 'warning');
      return;
    }

    try {
      await ApiService.patch(`/api/admin/company/${id}/status`, { 
        status: 'rejected',
        adminMessage: rejectReason 
      });
      showToast('Company rejected', 'info');
      setPendingCompanies(pendingCompanies.filter(c => c._id !== id));
      setRejectingId(null);
      setRejectReason('');
    } catch (error) {
      showToast('Failed to reject company', 'error');
    }
  };

  const handleLogout = async () => {
    await AuthService.logout();
    navigate('/login');
  };

  return (
    <div className="admin-dashboard">
      {ToastComponent}
      <div className="admin-header">
        <div className="admin-header-content">
          <h1>Admin Dashboard</h1>
          <button onClick={handleLogout} className="logout-btn-small">
            <FontAwesomeIcon icon={faSignOutAlt} /> Logout
          </button>
        </div>
      </div>

      <div className="admin-container">
        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-value">{pendingCompanies.length}</span>
            <span className="stat-label">Pending Requests</span>
          </div>
        </div>

        <h2 className="section-title">New Company Registrations</h2>

        {isLoading ? (
          <div className="loading">Loading requests...</div>
        ) : pendingCompanies.length === 0 ? (
          <div className="empty-state">No pending registrations at the moment.</div>
        ) : (
          <div className="requests-list">
            {pendingCompanies.map(company => (
              <div key={company._id} className="request-card">
                <div className="request-header">
                  <div className="company-info-main">
                    <div className="company-logo-placeholder">
                      <FontAwesomeIcon icon={faBuilding} />
                    </div>
                    <div>
                      <h3>{company.companyName}</h3>
                      <p className="request-date">Submitted: {new Date(company.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="status-badge pending">Pending Review</div>
                </div>

                <div className="request-body">
                  <div className="info-grid">
                    <div className="info-item">
                      <FontAwesomeIcon icon={faEnvelope} className="info-icon" />
                      <span>{company.email}</span>
                    </div>
                    <div className="info-item">
                      <FontAwesomeIcon icon={faPhone} className="info-icon" />
                      <span>{company.phone}</span>
                    </div>
                    <div className="info-item">
                      <FontAwesomeIcon icon={faMapMarkerAlt} className="info-icon" />
                      <span>{company.address}</span>
                    </div>
                  </div>
                  
                  <div className="company-description-box">
                    <h4>Description</h4>
                    <p>{company.description}</p>
                  </div>

                  {rejectingId === company._id ? (
                    <div className="rejection-form">
                      <textarea 
                        placeholder="Reason for rejection..."
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        autoFocus
                      />
                      <div className="action-buttons">
                        <button onClick={() => handleReject(company._id)} className="btn-confirm-reject">
                          Confirm Rejection
                        </button>
                        <button onClick={() => setRejectingId(null)} className="btn-cancel">
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="action-buttons">
                      <button onClick={() => handleApprove(company._id)} className="btn-approve">
                        <FontAwesomeIcon icon={faCheck} /> Approve
                      </button>
                      <button onClick={() => setRejectingId(company._id)} className="btn-reject">
                        <FontAwesomeIcon icon={faTimes} /> Reject
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
