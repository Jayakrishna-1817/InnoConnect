const User = require('../models/User');
const Company = require('../models/Company');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const ImageModerationService = require('../services/imageModeration');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

const otpStore = new Map();

const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

exports.sendOtp = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    let user = await User.findOne({ email });
    if (!user) {
      user = await Company.findOne({ email });
    }

    if (!user) {
      return res.status(404).json({ message: 'User not found with this email' });
    }

    const otp = generateOTP();
    const expiresAt = Date.now() + 10 * 60 * 1000;

    otpStore.set(email, { otp, expiresAt });

    const response = {
      message: 'OTP sent successfully'
    };

    if (process.env.EMAIL_USER) {
      try {
        const mailOptions = {
          from: process.env.EMAIL_USER,
          to: email,
          subject: 'Password Reset OTP - InnoConnect',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #2563eb;">InnoConnect</h2>
              <p>You requested a password reset. Use the OTP below to reset your password:</p>
              <div style="background-color: #f3f4f6; padding: 20px; text-align: center; margin: 20px 0;">
                <h1 style="color: #2563eb; margin: 0; font-size: 32px;">${otp}</h1>
              </div>
              <p>This OTP will expire in 10 minutes.</p>
              <p>If you didn't request this, please ignore this email.</p>
            </div>
          `
        };

        await transporter.sendMail(mailOptions);
        console.log('OTP email sent to:', email);
      } catch (emailError) {
        console.error('Email sending failed:', emailError);
        response.otp = otp;
        response.emailError = 'Failed to send email, but OTP generated';
      }
    } else {
      console.warn('EMAIL_USER not set. OTP will only be returned in response.');
      response.otp = otp;
    }

    res.status(200).json(response);

  } catch (error) {
    console.error('Send OTP error:', error);
    res.status(500).json({ message: 'Server error while sending OTP' });
  }
};

exports.verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ message: 'Email and OTP are required' });
    }

    const storedOtpData = otpStore.get(email);

    if (!storedOtpData) {
      return res.status(400).json({ message: 'OTP not found or expired' });
    }

    if (Date.now() > storedOtpData.expiresAt) {
      otpStore.delete(email);
      return res.status(400).json({ message: 'OTP has expired' });
    }

    if (storedOtpData.otp !== otp) {
      return res.status(400).json({ message: 'Invalid OTP' });
    }

    otpStore.set(email, { ...storedOtpData, verified: true });

    res.status(200).json({ message: 'OTP verified successfully' });

  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({ message: 'Server error while verifying OTP' });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { email, newPassword } = req.body;

    if (!email || !newPassword) {
      return res.status(400).json({ message: 'Email and new password are required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const storedOtpData = otpStore.get(email);

    if (!storedOtpData || !storedOtpData.verified) {
      return res.status(400).json({ message: 'OTP not verified. Please verify OTP first.' });
    }

    let user = await User.findOne({ email });
    
    if (!user) {
      user = await Company.findOne({ email });
    }

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    user.password = hashedPassword;
    await user.save();

    otpStore.delete(email);

    res.status(200).json({ message: 'Password reset successfully' });

  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ message: 'Server error while resetting password' });
  }
};

exports.registerUser = async (req, res) => {
  try {
    console.log('👤 User Registration request received:', req.body);
    console.log('📁 Uploaded file info:', req.file);

    const { email, password, name, address, phone } = req.body;

    if (!email || !password || !name || !address || !phone) {
      return res.status(400).json({ 
        message: 'All fields are required: email, password, name, address, phone',
        received: { email, name, address, phone }
      });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    let profilePhotoData = null;
    if (req.file) {
      console.log('📸 Processing user profile photo');
      
      // ─── NEW: Image Moderation ───
      const imageModeration = await ImageModerationService.moderateImage(req.file.buffer, req.file.originalname);
      if (!imageModeration.isValid) {
        console.log('🛑 Rejecting user registration due to unsafe profile photo');
        return res.status(400).json({ 
          message: 'Your profile photo was rejected by our content moderation safety check.',
          issues: imageModeration.issues
        });
      }
      
      profilePhotoData = {
        data: req.file.buffer,
        contentType: req.file.mimetype,
        filename: req.file.originalname
      };
      console.log('✅ User profile photo processed successfully');
    } else {
      console.log('ℹ️ No profile photo provided');
    }

    const user = new User({
      email,
      password: hashedPassword,
      userType: 'user',
      name,
      address,
      phone,
      profilePhoto: profilePhotoData
    });

    await user.save();

    const token = jwt.sign(
      { 
        userId: user._id, 
        userType: user.userType 
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    console.log('✅ User registered successfully:', email);
    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user._id,
        email: user.email,
        userType: user.userType,
        name: user.name,
        address: user.address,
        phone: user.phone,
        hasProfilePhoto: !!profilePhotoData
      }
    });

  } catch (error) {
    console.error('❌ User registration error:', error);
    res.status(500).json({ 
      message: 'Server error during user registration',
      error: error.message 
    });
  }
};

exports.registerCompany = async (req, res) => {
  try {
    console.log('🏢 Company Registration request received');
    console.log('📋 Request body:', req.body);
    console.log('📁 Uploaded file info:', {
      file: req.file,
      originalname: req.file?.originalname,
      mimetype: req.file?.mimetype,
      size: req.file?.size,
      bufferLength: req.file?.buffer?.length
    });

    const { 
      email, 
      password, 
      companyName, 
      companyAddress, 
      phone, 
      description 
    } = req.body;

    if (!email || !password || !companyName || !companyAddress || !phone || !description) {
      return res.status(400).json({ 
        message: 'All fields are required: email, password, companyName, companyAddress, phone, description',
        received: { email, companyName, companyAddress, phone, description }
      });
    }

    console.log('✅ All fields validated successfully');

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    let companyPhotoData = null;
    if (req.file) {
      console.log('📸 Processing company photo');
      
      // ─── NEW: Image Moderation ───
      const imageModeration = await ImageModerationService.moderateImage(req.file.buffer, req.file.originalname);
      if (!imageModeration.isValid) {
        console.log('🛑 Rejecting company registration due to unsafe company photo');
        return res.status(400).json({ 
          message: 'Your company photo was rejected by our content moderation safety check.',
          issues: imageModeration.issues
        });
      }

      companyPhotoData = {
        data: req.file.buffer,
        contentType: req.file.mimetype,
        filename: req.file.originalname
      };
      console.log('✅ Company photo processed successfully');
    } else {
      console.log('ℹ️ No company photo provided');
    }

    const user = new User({
      email,
      password: hashedPassword,
      userType: 'company'
    });

    await user.save();
    console.log('✅ User record created');

    const company = new Company({
      companyName,
      email,
      address: companyAddress,
      phone,
      description,
      companyPhoto: companyPhotoData,
      user: user._id,
      status: 'pending' // Default status
    });

    await company.save();
    console.log('✅ Company record created');

    user.company = company._id;
    await user.save();

    const token = jwt.sign(
      { 
        userId: user._id, 
        userType: user.userType, 
        companyId: company._id 
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    console.log('✅ Company registered successfully:', email);
    res.status(201).json({
      message: 'Company registered successfully',
      token,
      user: {
        id: user._id,
        email: user.email,
        userType: user.userType,
        companyId: company._id,
        companyName: company.companyName,
        hasCompanyPhoto: !!companyPhotoData
      }
    });

  } catch (error) {
    console.error('💥 Company registration error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ 
      message: 'Server error during company registration',
      error: error.message 
    });
  }
};

exports.login = async (req, res) => {
  try {
    console.log('🔐 Login attempt:', { email: req.body.email, role: req.body.role });
    const { email, password, role } = req.body;

    if (!email || !password || !role) {
      console.log('❌ Missing required fields');
      return res.status(400).json({ message: 'Email, password, and role are required' });
    }

    // ─── Admin Hardcoded Login ───
    if (role === 'admin') {
      const adminEmail = process.env.ADMIN_EMAIL;
      const adminPassword = process.env.ADMIN_PASSWORD;

      if (email !== adminEmail || password !== adminPassword) {
        console.log('❌ Invalid admin credentials');
        return res.status(401).json({ message: 'Invalid admin email or password' });
      }

      const token = jwt.sign(
        { userId: 'admin', userType: 'admin', email: adminEmail },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
      );

      console.log('✅ Admin logged in successfully');
      return res.json({
        message: 'Admin login successful',
        token,
        user: { id: 'admin', email: adminEmail, userType: 'admin', name: 'Administrator' }
      });
    }

    console.log('🔍 Looking up user:', email);
    const user = await User.findOne({ email }).populate('company');
    if (!user) {
      console.log('❌ User not found:', email);
      return res.status(400).json({ message: 'Invalid email or password' });
    }
    console.log('✅ User found:', { userType: user.userType, email: user.email });

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    if (user.userType !== role) {
      return res.status(400).json({ 
        message: `This account is registered as ${user.userType}. Please select "${user.userType}" role to login.` 
      });
    }
    
    // ─── Check Company Status ───
    if (user.userType === 'company' && user.company) {
      if (user.company.status === 'pending') {
        return res.status(403).json({ 
          message: 'Your company profile is under review. Please wait for admin approval.',
          status: 'pending'
        });
      }
      if (user.company.status === 'rejected') {
        return res.status(403).json({ 
          message: `Your company registration was rejected.`,
          status: 'rejected',
          reason: user.company.adminMessage || 'No reason provided'
        });
      }
    }

    const tokenPayload = {
      userId: user._id,
      userType: user.userType,
      email: user.email
    };

    if (user.userType === 'company' && user.company) {
      tokenPayload.companyId = user.company._id;
    }

    const token = jwt.sign(tokenPayload, process.env.JWT_SECRET, { expiresIn: '7d' });

    const userData = {
      id: user._id,
      email: user.email,
      userType: user.userType,
      name: user.name
    };

    if (user.userType === 'company' && user.company) {
      userData.companyId = user.company._id;
      userData.companyName = user.company.companyName;
      userData.hasCompanyPhoto = !!user.company.companyPhoto;
    }

    if (user.userType === 'user') {
      userData.name = user.name;
      userData.address = user.address;
      userData.phone = user.phone;
      userData.hasProfilePhoto = !!user.profilePhoto; // Add this line
    }

    res.json({
      message: 'Login successful',
      token,
      user: userData
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error during login' });
  }
};

// Get company photo
exports.getCompanyPhoto = async (req, res) => {
  try {
    const { companyId } = req.params;

    const company = await Company.findById(companyId).select('companyPhoto');
    if (!company || !company.companyPhoto || !company.companyPhoto.data) {
      return res.status(404).json({ message: 'Company photo not found' });
    }

    res.set('Content-Type', company.companyPhoto.contentType);
    res.set('Content-Disposition', `inline; filename="${company.companyPhoto.filename}"`);

    res.send(company.companyPhoto.data);

  } catch (error) {
    console.error('Get company photo error:', error);
    res.status(500).json({ message: 'Server error while fetching company photo' });
  }
};

// Get user profile photo
exports.getUserPhoto = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId).select('profilePhoto');
    if (!user || !user.profilePhoto || !user.profilePhoto.data) {
      return res.status(404).json({ message: 'User photo not found' });
    }

    res.set('Content-Type', user.profilePhoto.contentType);
    res.set('Content-Disposition', `inline; filename="${user.profilePhoto.filename}"`);

    res.send(user.profilePhoto.data);

  } catch (error) {
    console.error('Get user photo error:', error);
    res.status(500).json({ message: 'Server error while fetching user photo' });
  }
};

// Update user profile photo
exports.updateUserPhoto = async (req, res) => {
  try {
    const userId = req.user.id;

    if (!req.file) {
      return res.status(400).json({ message: 'No photo provided' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // ─── NEW: Image Moderation ───
    const imageModeration = await ImageModerationService.moderateImage(req.file.buffer, req.file.originalname);
    if (!imageModeration.isValid) {
      return res.status(400).json({ 
        message: 'Your new profile photo was rejected by our safety check.',
        issues: imageModeration.issues
      });
    }

    user.profilePhoto = {
      data: req.file.buffer,
      contentType: req.file.mimetype,
      filename: req.file.originalname
    };

    await user.save();

    res.json({ 
      message: 'Profile photo updated successfully',
      hasProfilePhoto: true
    });

  } catch (error) {
    console.error('Update user photo error:', error);
    res.status(500).json({ message: 'Server error while updating profile photo' });
  }
};

// Update company profile photo
exports.updateCompanyPhoto = async (req, res) => {
  try {
    const { companyId } = req.params;

    if (!req.file) {
      return res.status(400).json({ message: 'No photo provided' });
    }

    const company = await Company.findById(companyId);
    if (!company) {
      return res.status(404).json({ message: 'Company not found' });
    }

    // ─── NEW: Image Moderation ───
    const imageModeration = await ImageModerationService.moderateImage(req.file.buffer, req.file.originalname);
    if (!imageModeration.isValid) {
      return res.status(400).json({ 
        message: 'Your new company photo was rejected by our safety check.',
        issues: imageModeration.issues
      });
    }

    company.companyPhoto = {
      data: req.file.buffer,
      contentType: req.file.mimetype,
      filename: req.file.originalname
    };

    await company.save();

    res.json({ 
      message: 'Company photo updated successfully',
      hasCompanyPhoto: true
    });

  } catch (error) {
    console.error('Update company photo error:', error);
    res.status(500).json({ message: 'Server error while updating company photo' });
  }
};