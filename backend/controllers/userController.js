const User = require('../models/User');
const Company = require('../models/Company');

exports.getProfile = async (req, res) => {
  try {
    let profile;
    if (req.user.userType === 'company') {
      profile = await Company.findById(req.user.companyId).select('-password');
      // Add photo info to response
      profile = profile.toObject();
      profile.hasPhoto = !!profile.companyPhoto;
    } else {
      profile = await User.findById(req.user.id).select('-password');
      // Add photo info to response
      profile = profile.toObject();
      profile.hasPhoto = !!profile.profilePhoto;
      // Ensure winCounts is included in the response
      if (!profile.winCounts) {
        profile.winCounts = {
          first: 0,
          second: 0,
          third: 0
        };
      }
    }

    if (!profile) {
      return res.status(404).json({ message: 'Profile not found' });
    }

    res.json(profile);
  } catch (error) {
    console.error('Error fetching profile:', error);
    res.status(500).json({ message: 'Server error fetching profile' });
  }
};

// Update user profile
exports.updateProfile = async (req, res) => {
  try {
    const { name, address, phone } = req.body;
    const userId = req.user.id;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Update fields if provided
    if (name) user.name = name;
    if (address) user.address = address;
    if (phone) user.phone = phone;

    await user.save();

    // Return updated user data with photo info
    const updatedUser = await User.findById(userId).select('-password');
    const userResponse = updatedUser.toObject();
    userResponse.hasPhoto = !!updatedUser.profilePhoto;
    
    res.json({
      message: 'Profile updated successfully',
      user: userResponse
    });

  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ message: 'Server error updating profile' });
  }
};

// Update company profile
exports.updateCompanyProfile = async (req, res) => {
  try {
    const { companyName, address, phone, description } = req.body;
    const companyId = req.user.companyId;

    const company = await Company.findById(companyId);
    if (!company) {
      return res.status(404).json({ message: 'Company not found' });
    }

    // Update fields if provided
    if (companyName) company.companyName = companyName;
    if (address) company.address = address;
    if (phone) company.phone = phone;
    if (description) company.description = description;

    await company.save();

    const companyResponse = company.toObject();
    companyResponse.hasPhoto = !!company.companyPhoto;

    res.json({
      message: 'Company profile updated successfully',
      company: companyResponse
    });

  } catch (error) {
    console.error('Error updating company profile:', error);
    res.status(500).json({ message: 'Server error updating company profile' });
  }
};