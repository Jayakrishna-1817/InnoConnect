const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const upload = require('../middleware/upload');
const { authenticateToken } = require('../middleware/auth');

// Update registration routes to accept photos
router.post('/register/user', upload.single('profilePhoto'), authController.registerUser);
router.post('/register/company', upload.single('companyPhoto'), authController.registerCompany);
router.post('/login', authController.login);
router.post('/forgot-password', authController.sendOtp);
router.post('/send-otp', authController.sendOtp);
router.post('/verify-otp', authController.verifyOtp);
router.post('/reset-password', authController.resetPassword);

// Photo routes for both users and companies
router.get('/company/:companyId/photo', authController.getCompanyPhoto);
router.put('/company/:companyId/photo', authenticateToken, upload.single('companyPhoto'), authController.updateCompanyPhoto);
router.get('/user/:userId/photo', authController.getUserPhoto);
router.put('/user/photo', authenticateToken, upload.single('profilePhoto'), authController.updateUserPhoto);

module.exports = router;