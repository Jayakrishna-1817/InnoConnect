const express = require('express');
const { 
  getAllPosts, 
  createPost, 
  likePost, 
  submitIdea, 
  getPostsByCompany,
  deletePost,
  updateIdea,
  deleteIdea,
  voteIdea,
  getSortedIdeas,
  getUserStats,
  selectWinners,
  likeIdea
} = require('../controllers/postController');
const { authenticateToken } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { botCheck, submissionLimiter, voteLimiter } = require('../middleware/botProtection');

const router = express.Router();

router.get('/', getAllPosts);
router.get('/my-posts', authenticateToken, getPostsByCompany);
router.post('/', authenticateToken, botCheck, upload.single('image'), createPost);
router.post('/:id/like', authenticateToken, botCheck, voteLimiter, likePost);
router.post('/:id/ideas', authenticateToken, botCheck, submissionLimiter, submitIdea);
router.delete('/:id', authenticateToken, deletePost);
router.put('/:postId/ideas/:ideaId', authenticateToken, updateIdea);
router.delete('/:postId/ideas/:ideaId', authenticateToken, deleteIdea);
router.post('/:postId/ideas/:ideaId/vote', authenticateToken, botCheck, voteLimiter, voteIdea);
router.post('/:postId/ideas/:ideaId/like', authenticateToken, botCheck, voteLimiter, likeIdea);
router.get('/:postId/ideas/sorted', getSortedIdeas);
router.get('/user/:userId/stats', authenticateToken, getUserStats);
router.post('/:id/select-winners', authenticateToken, selectWinners);

module.exports = router;