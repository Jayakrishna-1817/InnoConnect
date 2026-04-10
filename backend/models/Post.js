const mongoose = require('mongoose');

const postSchema = new mongoose.Schema({
  companyId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Company', 
    required: true 
  },
  companyName: { 
    type: String, 
    required: true 
  },
  imageUrl: { 
    type: String, 
    required: true 
  },
  description: { 
    type: String, 
    required: true 
  },
  likes: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  }],
  ideas: [{
    userId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User', 
      required: true 
    },
    userEmail: { 
      type: String, 
      required: true 
    },
    userName: { 
      type: String, 
      required: true 
    },
    idea: { 
      type: String, 
      required: true 
    },
    originalIdea: {
      type: String,
      default: ''
    },
    isMeaningful: {
      type: Boolean,
      default: true
    },
    moderationScore: {
      type: Number,
      default: 100
    },
    moderationReasons: [String],
    grammarCorrections: [{
      original: String,
      suggestion: String,
      rule: String,
      message: String
    }],
    moderationCategory: {
      type: String,
      default: 'approved'
    },
    relevanceScore: {
      type: Number,
      default: 100
    },
    isDuplicate: {
      type: Boolean,
      default: false
    },
    qualityTier: {
      type: String,
      enum: ['high', 'medium', 'low', 'rejected'],
      default: 'medium'
    },
    votes: [{ 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User' 
    }],
    voteCount: {
      type: Number,
      default: 0
    },
    ideaLikes: [{ 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User' 
    }],
    ideaLikesCount: {
      type: Number,
      default: 0
    },
    submittedAt: { 
      type: Date, 
      default: Date.now 
    }
  }],
  winners: {
    first: {
      userId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User' 
      },
      userName: String,
      ideaText: String
    },
    second: {
      userId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User' 
      },
      userName: String,
      ideaText: String
    },
    third: {
      userId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User' 
      },
      userName: String,
      ideaText: String
    }
  },
  createdAt: { 
    type: Date, 
    default: Date.now 
  }
});

postSchema.index({ companyId: 1, createdAt: -1 });
postSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Post', postSchema);