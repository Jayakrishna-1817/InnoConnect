const express = require('express');
const { getProfile, updateProfile, updateCompanyProfile } = require('../controllers/userController');
const { authenticateToken } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

router.get('/profile', authenticateToken, getProfile);
router.put('/profile', authenticateToken, updateProfile);
router.put('/company-profile', authenticateToken, updateCompanyProfile);

module.exports = router;