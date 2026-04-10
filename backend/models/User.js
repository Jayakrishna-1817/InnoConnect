const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true
  },
  password: {
    type: String,
    required: true
  },
  userType: {
    type: String,
    enum: ['user', 'company', 'admin'],
    required: true
  },
  company: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company'
  },
  name: String,
  address: String,
  phone: String,
  profilePhoto: {
    data: Buffer,
    contentType: String,
    filename: String
  },
  stars: {
    type: Number,
    default: 0
  },
  totalVotesReceived: {
    type: Number,
    default: 0
  },
  winCounts: {
    first: {
      type: Number,
      default: 0
    },
    second: {
      type: Number,
      default: 0
    },
    third: {
      type: Number,
      default: 0
    }
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('User', userSchema);