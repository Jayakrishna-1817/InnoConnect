import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUser, faBuilding } from '@fortawesome/free-solid-svg-icons';
import ApiService from '../services/apiService';
import { useToast } from '../components/Toast';
import './RegisterScreen.css';

const RegisterScreen = () => {
  const navigate = useNavigate();
  const { showToast, ToastComponent } = useToast();
  const [userType, setUserType] = useState('user');
  const [isLoading, setIsLoading] = useState(false);

  // Common fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // User fields
  const [name, setName] = useState('');
  const [userAddress, setUserAddress] = useState('');
  const [userPhone, setUserPhone] = useState('');

  // Company fields
  const [companyName, setCompanyName] = useState('');
  const [companyAddress, setCompanyAddress] = useState('');
  const [companyPhone, setCompanyPhone] = useState('');
  const [description, setDescription] = useState('');
  const [companyPhoto, setCompanyPhoto] = useState(null);

  const handlePhotoChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setCompanyPhoto(e.target.files[0]);
    }
  };

  const handleRegister = async () => {
    if (!email || !password) {
      showToast('Please fill in email and password', 'error');
      return;
    }

    setIsLoading(true);
    try {
      let response;

      if (userType === 'user') {
        if (!name || !userAddress || !userPhone) {
          showToast('Please fill in all user fields', 'error');
          setIsLoading(false);
          return;
        }

        response = await ApiService.post('/api/auth/register/user', {
          email,
          password,
          name,
          address: userAddress,
          phone: userPhone
        });
      } else {
        if (!companyName || !companyAddress || !companyPhone || !description) {
          showToast('Please fill in all company fields', 'error');
          setIsLoading(false);
          return;
        }

        const formData = new FormData();
        formData.append('email', email);
        formData.append('password', password);
        formData.append('companyName', companyName);
        formData.append('companyAddress', companyAddress);
        formData.append('phone', companyPhone);
        formData.append('description', description);
        
        if (companyPhoto) {
          formData.append('companyPhoto', companyPhoto);
        }

        response = await ApiService.postWithImage('/api/auth/register/company', formData);
      }

      if (response.status === 201) {
        if (userType === 'company') {
          navigate('/under-review', {
            state: { companyName: companyName, status: 'pending' }
          });
        } else {
          showToast('Registered Successfully!', 'success');
          setTimeout(() => navigate('/login'), 2500);
        }
      }
    } catch (error) {
      console.error('Registration error:', error);
      const message = error.response?.data?.message || 'Registration failed';
      showToast(message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="register-screen">
      {ToastComponent}
      <div className="register-container">
        <h1 className="register-title">Register</h1>

        <div className="role-selector">
          <label className="role-option">
            <input
              type="radio"
              value="user"
              checked={userType === 'user'}
              onChange={(e) => setUserType(e.target.value)}
            />
            <FontAwesomeIcon icon={faUser} className="role-icon" />
            <span>Innovator</span>
          </label>
          <label className="role-option">
            <input
              type="radio"
              value="company"
              checked={userType === 'company'}
              onChange={(e) => setUserType(e.target.value)}
            />
            <FontAwesomeIcon icon={faBuilding} className="role-icon" />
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

        {userType === 'user' ? (
          <>
            <input
              type="text"
              placeholder="Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-field"
            />
            <input
              type="text"
              placeholder="Address"
              value={userAddress}
              onChange={(e) => setUserAddress(e.target.value)}
              className="input-field"
            />
            <input
              type="tel"
              placeholder="Phone"
              value={userPhone}
              onChange={(e) => setUserPhone(e.target.value)}
              className="input-field"
            />
          </>
        ) : (
          <>
            <input
              type="text"
              placeholder="Company Name"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="input-field"
            />
            <input
              type="text"
              placeholder="Company Address"
              value={companyAddress}
              onChange={(e) => setCompanyAddress(e.target.value)}
              className="input-field"
            />
            <input
              type="tel"
              placeholder="Phone"
              value={companyPhone}
              onChange={(e) => setCompanyPhone(e.target.value)}
              className="input-field"
            />
            <textarea
              placeholder="Company Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input-field textarea-field"
              rows="4"
            />
            <div className="file-upload">
              <label className="file-upload-label">
                {companyPhoto ? companyPhoto.name : 'Upload Company Photo (Optional)'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  style={{ display: 'none' }}
                />
              </label>
            </div>
          </>
        )}

        <button
          onClick={handleRegister}
          disabled={isLoading}
          className="btn btn-primary"
        >
          {isLoading ? 'Registering...' : 'Register'}
        </button>

        <button
          onClick={() => navigate('/login')}
          className="btn btn-text"
        >
          Already have an account? Login
        </button>
      </div>
    </div>
  );
};

export default RegisterScreen;
