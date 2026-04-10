const Company = require('../models/Company');
const User = require('../models/User');

// Get all companies with a specific status (default to pending)
exports.getCompaniesByStatus = async (req, res) => {
  try {
    const { status = 'pending' } = req.query;
    
    console.log(`👨‍⚖️ Admin fetching companies with status: ${status}`);
    
    // Also match companies with no status field (legacy registrations before approval system)
    const query = status === 'pending'
      ? { $or: [{ status: 'pending' }, { status: { $exists: false } }, { status: null }] }
      : { status };

    const companies = await Company.find(query)
      .populate('user', 'email name createdAt')
      .sort({ createdAt: -1 });
      
    res.json(companies);
  } catch (error) {
    console.error('Error fetching pending companies:', error);
    res.status(500).json({ message: 'Server error fetching companies' });
  }
};

// Approve or Reject a company
exports.updateCompanyStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, adminMessage } = req.body;
    
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status. Must be approved or rejected.' });
    }
    
    console.log(`👨‍⚖️ Admin updating company ${id} status to: ${status}`);
    
    const company = await Company.findById(id);
    if (!company) {
      return res.status(404).json({ message: 'Company not found' });
    }
    
    company.status = status;
    if (adminMessage !== undefined) {
      company.adminMessage = adminMessage;
    }
    
    await company.save();
    
    console.log(`✅ Company ${company.companyName} is now ${status}`);
    res.json({ 
      message: `Company ${status} successfully`,
      company: {
        id: company._id,
        name: company.companyName,
        status: company.status
      }
    });
  } catch (error) {
    console.error('Error updating company status:', error);
    res.status(500).json({ message: 'Server error updating company status' });
  }
};

// Get single company details for admin review
exports.getCompanyDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const company = await Company.findById(id).populate('user', '-password');
    
    if (!company) {
      return res.status(404).json({ message: 'Company not found' });
    }
    
    res.json(company);
  } catch (error) {
    console.error('Error fetching company details:', error);
    res.status(500).json({ message: 'Server error fetching company details' });
  }
};
