const Post = require('../models/Post');
const Company = require('../models/Company');
const User = require('../models/User');
const path = require('path');
const fs = require('fs');
const ContentModerationService = require('../services/contentModeration');
const ImageModerationService = require('../services/imageModeration');

exports.getAllPosts = async (req, res) => {
  try {
    console.log('Fetching all posts...');
    const posts = await Post.find()
      .populate('companyId', 'companyName')
      .sort({ createdAt: -1 });
    
    // Return all ideas — moderation flags are stored in DB but we don't
    // silently hide them from the public feed (this caused Ideas count = 0)
    const postsData = posts.map(post => post.toObject());
    
    console.log(`Found ${postsData.length} posts`);
    res.json(postsData);
  } catch (error) {
    console.error('Error fetching posts:', error);
    res.status(500).json({ message: 'Server error fetching posts' });
  }
};

exports.createPost = async (req, res) => {
  try {
    console.log('=== CREATE POST START ===');
    console.log('User:', req.user);
    console.log('Request body:', req.body);
    console.log('File details:', req.file);

    if (req.user.userType !== 'company') {
      return res.status(403).json({ message: 'Only companies can create posts' });
    }

    const { description } = req.body;
    
    if (!description || description.trim().length === 0) {
      return res.status(400).json({ message: 'Description is required' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'Image is required' });
    }

    if (!req.file.buffer) {
      return res.status(400).json({ message: 'Invalid image file' });
    }

    const company = await Company.findById(req.user.companyId);
    if (!company) {
      return res.status(404).json({ message: 'Company not found' });
    }

    console.log('Found company:', company.companyName);

    // ─── NEW: Image Moderation Check ───
    console.log('🤖 Running image moderation check...');
    const imageModeration = await ImageModerationService.moderateImage(req.file.buffer, req.file.originalname);
    
    if (!imageModeration.isValid) {
      console.log('🛑 Rejecting post due to unsafe image content:', imageModeration.issues);
      return res.status(400).json({ 
        message: 'Your image was rejected by our content moderation safety check.',
        issues: imageModeration.issues
      });
    }
    console.log('✅ Image moderation passed');

    // Create uploads directory if it doesn't exist
    const uploadsDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    // Generate unique filename
    const timestamp = Date.now();
    const fileExtension = path.extname(req.file.originalname);
    const filename = `post_${timestamp}${fileExtension}`;
    const filepath = path.join(uploadsDir, filename);

    // Save file to disk
    fs.writeFileSync(filepath, req.file.buffer);
    console.log('File saved to:', filepath);

    // Create the post with file path
    const post = new Post({
      companyId: company._id,
      companyName: company.companyName,
      imageUrl: `/uploads/${filename}`, // Use file path
      description: description.trim(),
      likes: [],
      ideas: []
    });

    await post.save();
    console.log('Post saved successfully:', post._id);

    console.log('=== CREATE POST SUCCESS ===');
    res.status(201).json({ 
      message: 'Post created successfully', 
      post: {
        _id: post._id,
        companyId: post.companyId,
        companyName: post.companyName,
        imageUrl: `/uploads/${filename}`,
        description: post.description,
        likes: post.likes,
        ideas: post.ideas,
        createdAt: post.createdAt
      }
    });

  } catch (error) {
    console.error('=== CREATE POST ERROR ===');
    console.error('Error details:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ 
      message: 'Server error creating post',
      error: error.message 
    });
  }
};

exports.likePost = async (req, res) => {
  try {
    const postId = req.params.id;
    const userId = req.user.id;

    console.log(`Like post ${postId} by user ${userId}`);

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const alreadyLiked = post.likes.includes(userId);
    if (alreadyLiked) {
      post.likes = post.likes.filter(id => id.toString() !== userId);
      await post.save();
      return res.json({ 
        message: 'Post unliked', 
        liked: false, 
        likesCount: post.likes.length 
      });
    } else {
      post.likes.push(userId);
      await post.save();
      return res.json({ 
        message: 'Post liked', 
        liked: true, 
        likesCount: post.likes.length 
      });
    }
  } catch (error) {
    console.error('Error liking post:', error);
    res.status(500).json({ message: 'Server error liking post' });
  }
};

exports.getPostsByCompany = async (req, res) => {
  try {
    console.log('Fetching posts for company:', req.user.companyId);
    
    if (req.user.userType !== 'company') {
      return res.status(403).json({ message: 'Only companies can access this endpoint' });
    }

    // Make sure we have companyId
    if (!req.user.companyId) {
      return res.status(400).json({ message: 'Company ID not found' });
    }

    const posts = await Post.find({ companyId: req.user.companyId })
      .populate('companyId', 'companyName')
      .sort({ createdAt: -1 });
    
    // Companies can see ALL submitted ideas (including moderated ones)
    // so they can review, pick winners, and make informed decisions.
    const postsData = posts.map(post => post.toObject());
    
    console.log(`Found ${postsData.length} posts for company ${req.user.companyId}`);
    res.json(postsData);
  } catch (error) {
    console.error('Error fetching company posts:', error);
    res.status(500).json({ message: 'Server error fetching company posts' });
  }
};
// Delete a post (only for the company that created it)
exports.deletePost = async (req, res) => {
  try {
    console.log('🗑️ Delete post request:', req.params.id);
    console.log('User making request:', req.user);

    if (req.user.userType !== 'company') {
      return res.status(403).json({ message: 'Only companies can delete posts' });
    }

    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Check if the post belongs to the company making the request
    if (post.companyId.toString() !== req.user.companyId) {
      return res.status(403).json({ message: 'You can only delete your own company posts' });
    }

    await Post.findByIdAndDelete(req.params.id);
    
    console.log('✅ Post deleted successfully:', req.params.id);
    res.status(200).json({ message: 'Post deleted successfully' });

  } catch (error) {
    console.error('❌ Delete post error:', error);
    res.status(500).json({ message: 'Server error while deleting post' });
  }
};
// Update an idea
exports.updateIdea = async (req, res) => {
  try {
    const { postId, ideaId } = req.params;
    const { idea } = req.body;
    const userId = req.user.id;

    if (!idea || idea.trim().length === 0) {
      return res.status(400).json({ message: 'Idea content is required' });
    }

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Find the idea
    const ideaIndex = post.ideas.findIndex(
      i => i._id.toString() === ideaId && i.userId.toString() === userId
    );

    if (ideaIndex === -1) {
      return res.status(404).json({ message: 'Idea not found or not authorized' });
    }

    // Update the idea
    post.ideas[ideaIndex].idea = idea.trim();
    await post.save();

    res.json({ 
      message: 'Idea updated successfully',
      idea: post.ideas[ideaIndex]
    });
  } catch (error) {
    console.error('Error updating idea:', error);
    res.status(500).json({ message: 'Server error updating idea' });
  }
};

// Delete an idea
exports.deleteIdea = async (req, res) => {
  try {
    const { postId, ideaId } = req.params;
    const userId = req.user.id;

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Check if user is the post's company owner
    const isPostOwner = req.user.userType === 'company' &&
      req.user.companyId &&
      post.companyId.toString() === req.user.companyId.toString();

    // Find the idea — idea author OR post owner can delete
    const ideaIndex = post.ideas.findIndex(i => {
      if (i._id.toString() !== ideaId) return false;
      return i.userId.toString() === userId || isPostOwner;
    });

    if (ideaIndex === -1) {
      return res.status(404).json({ message: 'Idea not found or not authorized' });
    }

    // Remove the idea
    post.ideas.splice(ideaIndex, 1);
    await post.save();

    res.json({ message: 'Idea deleted successfully' });
  } catch (error) {
    console.error('Error deleting idea:', error);
    res.status(500).json({ message: 'Server error deleting idea' });
  }
};
exports.submitIdea = async (req, res) => {
  try {
    if (req.user.userType !== 'user') {
      return res.status(403).json({ message: 'Only users can submit ideas' });
    }

    const postId = req.params.id;
    const { idea } = req.body;

    if (!idea || idea.trim().length === 0) {
      return res.status(400).json({ message: 'Idea content is required' });
    }

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    console.log('🤖 Running ML content moderation + grammar correction on idea...');
    
    // ML Content Moderation + Grammar Correction (async)
    // Pass post description for relevance and existing ideas for duplicate detection
    const moderationResult = await ContentModerationService.moderateAndCorrect(
      idea, 
      post.description, 
      post.ideas
    );
    
    console.log('ML Moderation Result:', {
      isValid: moderationResult.isValid,
      score: moderationResult.score,
      moderationCategory: moderationResult.moderationCategory,
      qualityTier: moderationResult.qualityTier,
      isDuplicate: moderationResult.isDuplicate,
      relevanceScore: moderationResult.relevanceScore,
      grammarCorrections: moderationResult.grammarCorrections?.length || 0
    });

    // Strict Rejection logic: Block invalid content
    if (!moderationResult.isValid) {
      console.log(`🛑 Rejecting ${moderationResult.moderationCategory} idea from user ${user.name}`);
      
      let errorMessage = 'Your submission was rejected by our content moderation system.';
      if (moderationResult.moderationCategory === 'gibberish') {
        errorMessage = 'Your comment appears to be gibberish or nonsensical. Please provide a meaningful idea.';
      } else if (moderationResult.moderationCategory === 'unparliamentary' || moderationResult.moderationCategory === 'toxicity') {
        errorMessage = 'Your comment contains unparliamentary or inappropriate language and has been blocked.';
      } else if (moderationResult.moderationCategory === 'spam') {
        errorMessage = 'Your comment has been flagged as spam.';
      } else if (moderationResult.moderationCategory === 'low_relevance') {
        errorMessage = 'Your comment does not seem relevant to this post\'s topic.';
      } else if (moderationResult.isDuplicate) {
        errorMessage = 'A very similar idea already exists for this post.';
      }

      return res.status(400).json({ 
        message: errorMessage,
        category: moderationResult.moderationCategory,
        issues: moderationResult.issues
      });
    }

    const newIdea = {
      userId: user._id,
      userEmail: user.email,
      userName: user.name,
      idea: moderationResult.correctedText || idea.trim(),
      originalIdea: idea.trim(),
      isMeaningful: moderationResult.isValid,
      moderationScore: moderationResult.score,
      moderationReasons: moderationResult.issues || [],
      grammarCorrections: moderationResult.grammarCorrections || [],
      moderationCategory: moderationResult.moderationCategory,
      relevanceScore: moderationResult.relevanceScore,
      isDuplicate: moderationResult.isDuplicate,
      qualityTier: moderationResult.qualityTier,
      votes: [],
      voteCount: 0,
      submittedAt: new Date()
    };

    post.ideas.push(newIdea);
    await post.save();

    res.json({ 
      message: 'Idea submitted successfully',
      idea: newIdea
    });
  } catch (error) {
    console.error('Error submitting idea:', error);
    res.status(500).json({ message: 'Server error submitting idea' });
  }
};

// Vote on an idea
exports.voteIdea = async (req, res) => {
  try {
    const { postId, ideaId } = req.params;
    const userId = req.user.id;

    console.log(`🗳️ Vote request: User ${userId} voting on idea ${ideaId} in post ${postId}`);

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Find the idea
    const idea = post.ideas.id(ideaId);
    if (!idea) {
      return res.status(404).json({ message: 'Idea not found' });
    }

    // Check if user already voted
    const hasVoted = idea.votes.includes(userId);
    
    if (hasVoted) {
      // Remove vote (unvote)
      idea.votes = idea.votes.filter(id => id.toString() !== userId);
      idea.voteCount = idea.votes.length;
      console.log('🔻 Vote removed');
    } else {
      // Add vote
      idea.votes.push(userId);
      idea.voteCount = idea.votes.length;
      console.log('🔺 Vote added');
    }

    await post.save();

    // Update user stars based on total votes received
    await updateUserStars(idea.userId);

    res.json({ 
      message: hasVoted ? 'Vote removed' : 'Vote added',
      voted: !hasVoted,
      voteCount: idea.voteCount,
      ideaId: idea._id
    });
  } catch (error) {
    console.error('Error voting on idea:', error);
    res.status(500).json({ message: 'Server error voting on idea' });
  }
};

// Get sorted ideas for a post (sorted by votes)
exports.getSortedIdeas = async (req, res) => {
  try {
    const { postId } = req.params;

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Sort ideas by vote count (descending)
    const sortedIdeas = post.ideas.sort((a, b) => b.voteCount - a.voteCount);

    res.json({
      ideas: sortedIdeas,
      totalIdeas: sortedIdeas.length
    });
  } catch (error) {
    console.error('Error getting sorted ideas:', error);
    res.status(500).json({ message: 'Server error getting ideas' });
  }
};

// Helper function to update user stars based on votes received
async function updateUserStars(userId) {
  try {
    // Find all ideas by this user across all posts
    const posts = await Post.find({ 'ideas.userId': userId });
    
    let totalVotes = 0;
    posts.forEach(post => {
      post.ideas.forEach(idea => {
        if (idea.userId.toString() === userId.toString()) {
          totalVotes += idea.voteCount || 0;
        }
      });
    });

    // Calculate stars (1 star per 5 votes, max 5 stars)
    const stars = Math.min(5, Math.floor(totalVotes / 5));

    // Update user
    await User.findByIdAndUpdate(userId, {
      totalVotesReceived: totalVotes,
      stars: stars
    });

    console.log(`⭐ Updated user ${userId} stars: ${stars} (${totalVotes} total votes)`);
  } catch (error) {
    console.error('Error updating user stars:', error);
  }
}

// Get user statistics
exports.getUserStats = async (req, res) => {
  try {
    const userId = req.params.userId || req.user.id;

    const user = await User.findById(userId).select('name email stars totalVotesReceived');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Count ideas submitted
    const posts = await Post.find({ 'ideas.userId': userId });
    let ideaCount = 0;
    posts.forEach(post => {
      post.ideas.forEach(idea => {
        if (idea.userId.toString() === userId.toString()) {
          ideaCount++;
        }
      });
    });

    res.json({
      user: {
        name: user.name,
        email: user.email,
        stars: user.stars || 0,
        totalVotesReceived: user.totalVotesReceived || 0,
        ideasSubmitted: ideaCount
      }
    });
  } catch (error) {
    console.error('Error getting user stats:', error);
    res.status(500).json({ message: 'Server error getting user stats' });
  }
};

exports.selectWinners = async (req, res) => {
  try {
    console.log('--- TEST: SELECT WINNERS ENDPOINT HIT ---');
    console.log('=== SELECT WINNERS START ===');
    console.log('Post ID:', req.params.id);
    console.log('User:', req.user);
    console.log('Winners data:', req.body);

    const { firstPlaceIdeaId, secondPlaceIdeaId, thirdPlaceIdeaId } = req.body;

    // Only the first place winner is now required
    if (!firstPlaceIdeaId) {
      return res.status(400).json({ message: 'At least the first place winner must be selected' });
    }

    // Find the post
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Verify the user is the post owner
    if (post.companyId.toString() !== req.user.companyId.toString()) {
      return res.status(403).json({ message: 'Only the post creator can select winners' });
    }

    // Find the ideas conditionally
    const firstIdea = post.ideas.id(firstPlaceIdeaId);
    if (!firstIdea) {
      return res.status(404).json({ message: 'First place idea not found' });
    }

    const secondIdea = secondPlaceIdeaId ? post.ideas.id(secondPlaceIdeaId) : null;
    const thirdIdea = thirdPlaceIdeaId ? post.ideas.id(thirdPlaceIdeaId) : null;

    // Ensure uniqueness among provided winners
    const selectedUserIds = [firstIdea.userId.toString()];
    if (secondIdea) selectedUserIds.push(secondIdea.userId.toString());
    if (thirdIdea) selectedUserIds.push(thirdIdea.userId.toString());

    if (new Set(selectedUserIds).size !== selectedUserIds.length) {
      return res.status(400).json({ message: 'Winners must be different users' });
    }

    // If winners were previously selected, decrement their old win counts
    if (post.winners) {
      if (post.winners.first && post.winners.first.userId) {
        await User.findByIdAndUpdate(post.winners.first.userId, { $inc: { 'winCounts.first': -1 } });
      }
      if (post.winners.second && post.winners.second.userId) {
        await User.findByIdAndUpdate(post.winners.second.userId, { $inc: { 'winCounts.second': -1 } });
      }
      if (post.winners.third && post.winners.third.userId) {
        await User.findByIdAndUpdate(post.winners.third.userId, { $inc: { 'winCounts.third': -1 } });
      }
    }

    // Update post with winners
    post.winners = {
      first: {
        userId: firstIdea.userId,
        userName: firstIdea.userName,
        ideaText: firstIdea.idea
      },
      second: secondIdea ? {
        userId: secondIdea.userId,
        userName: secondIdea.userName,
        ideaText: secondIdea.idea
      } : { userId: null, userName: '', ideaText: '' },
      third: thirdIdea ? {
        userId: thirdIdea.userId,
        userName: thirdIdea.userName,
        ideaText: thirdIdea.idea
      } : { userId: null, userName: '', ideaText: '' }
    };

    await post.save();

    // Update user win counts only for those selected
    await User.findByIdAndUpdate(firstIdea.userId, { $inc: { 'winCounts.first': 1 } });
    if (secondIdea) {
      await User.findByIdAndUpdate(secondIdea.userId, { $inc: { 'winCounts.second': 1 } });
    }
    if (thirdIdea) {
      await User.findByIdAndUpdate(thirdIdea.userId, { $inc: { 'winCounts.third': 1 } });
    }

    console.log('✅ Winners selected successfully');
    res.json({ 
      message: 'Winners selected successfully',
      winners: post.winners
    });
  } catch (error) {
    console.error('❌ Error selecting winners:', error);
    res.status(500).json({ message: 'Server error selecting winners' });
  }
};

// Like an idea (comment)
exports.likeIdea = async (req, res) => {
  try {
    const { postId, ideaId } = req.params;
    const userId = req.user.id;

    console.log(`Like idea ${ideaId} in post ${postId} by user ${userId}`);

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const idea = post.ideas.id(ideaId);
    if (!idea) {
      return res.status(404).json({ message: 'Idea not found' });
    }

    // Initialize ideaLikes array if it doesn't exist
    if (!idea.ideaLikes) {
      idea.ideaLikes = [];
    }

    const alreadyLiked = idea.ideaLikes.some(id => id.toString() === userId);
    
    if (alreadyLiked) {
      // Unlike the idea
      idea.ideaLikes = idea.ideaLikes.filter(id => id.toString() !== userId);
      idea.ideaLikesCount = idea.ideaLikes.length;
      await post.save();
      return res.json({ 
        message: 'Idea unliked', 
        liked: false, 
        likesCount: idea.ideaLikes.length 
      });
    } else {
      // Like the idea
      idea.ideaLikes.push(userId);
      idea.ideaLikesCount = idea.ideaLikes.length;
      await post.save();
      return res.json({ 
        message: 'Idea liked', 
        liked: true, 
        likesCount: idea.ideaLikes.length 
      });
    }
  } catch (error) {
    console.error('Error liking idea:', error);
    res.status(500).json({ message: 'Server error liking idea' });
  }
};