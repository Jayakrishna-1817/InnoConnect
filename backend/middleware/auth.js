const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Company = require('../models/Company');

const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('Decoded token:', decoded);

    // ─── Hardcoded Admin Token ───
    if (decoded.userType === 'admin' && decoded.userId === 'admin') {
      req.user = {
        id: 'admin',
        email: decoded.email,
        userType: 'admin',
        name: 'Administrator'
      };
      console.log('Authenticated admin user');
      return next();
    }

    let user;
    if (decoded.userType === 'company') {
      user = await User.findById(decoded.userId)
        .populate('company')
        .select('-password');
      
      if (!user) {
        return res.status(403).json({ message: 'User not found' });
      }

      // Check if company exists and get companyId
      if (user.company) {
        req.user = {
          id: user._id.toString(),
          email: user.email,
          userType: user.userType,
          name: user.company.companyName,
          companyId: user.company._id.toString(),
          companyName: user.company.companyName,
        };
      } else {
        return res.status(400).json({ message: 'Company profile not found' });
      }
    } else {
      user = await User.findById(decoded.userId).select('-password');
      if (!user) {
        return res.status(403).json({ message: 'User not found' });
      }

      req.user = {
        id: user._id.toString(),
        email: user.email,
        userType: user.userType,
        name: user.name,
      };
    }

    console.log('Authenticated user:', req.user);
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(403).json({ message: 'Invalid or expired token' });
  }
};

module.exports = { authenticateToken };