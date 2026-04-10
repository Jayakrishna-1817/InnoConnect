const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticateToken } = require('../middleware/auth');

// Middleware to check if user is admin
const adminOnly = (req, res, next) => {
  if (req.user && req.user.userType === 'admin') {
    next();
  } else {
    res.status(403).json({ message: 'Access denied: Admin only' });
  }
};

// Route to get companies with a specific status
router.get('/companies', authenticateToken, adminOnly, adminController.getCompaniesByStatus);

// Route to get single company details
router.get('/company/:id', authenticateToken, adminOnly, adminController.getCompanyDetails);

// Route to update company status
router.patch('/company/:id/status', authenticateToken, adminOnly, adminController.updateCompanyStatus);

module.exports = router;
