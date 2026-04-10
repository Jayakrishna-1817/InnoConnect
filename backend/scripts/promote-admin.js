const mongoose = require('mongoose');
const User = require('../models/User');
require('dotenv').config();

const email = process.argv[2];

if (!email) {
  console.log('Usage: node promote-admin.js <email>');
  process.exit(1);
}

const promote = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/innoconnect');
    console.log('✅ Connected to MongoDB');

    const user = await User.findOne({ email });
    if (!user) {
      console.log(`❌ User with email ${email} not found.`);
      process.exit(1);
    }

    user.userType = 'admin';
    await user.save();

    console.log(`🎉 User ${email} has been promoted to ADMIN successfully!`);
    console.log('You can now login as Admin using this email.');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error promoting user:', error);
    process.exit(1);
  }
};

promote();
