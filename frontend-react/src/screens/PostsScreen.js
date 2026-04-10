import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus, faImage, faPaperPlane, faTimes } from '@fortawesome/free-solid-svg-icons';
import PostCard from '../components/PostCard';
import BottomNavBar from '../components/BottomNavBar';
import ApiService from '../services/apiService';
import AuthService from '../services/authService';
import { Post } from '../models/Post';
import { useToast } from '../components/Toast';
import './PostsScreen.css';

const PostsScreen = ({ themeToggle }) => {
  const navigate = useNavigate();
  const { showToast, ToastComponent } = useToast();
  const [posts, setPosts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userData, setUserData] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [showIdeaDialog, setShowIdeaDialog] = useState(false);
  const [showWinnersDialog, setShowWinnersDialog] = useState(false);
  const [selectedPost, setSelectedPost] = useState(null);
  const [ideaText, setIdeaText] = useState('');
  const [selectedWinners, setSelectedWinners] = useState({
    first: null,
    second: null,
    third: null
  });

  // Create post fields
  const [postDescription, setPostDescription] = useState('');
  const [postImage, setPostImage] = useState(null);

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    await checkAuthStatus();
    await fetchPosts();
  };

  const checkAuthStatus = async () => {
    try {
      const loggedIn = await AuthService.isLoggedIn();
      const user = await AuthService.getUserData();

      console.log('🔐 Auth Status Check:');
      console.log('   - Logged in:', loggedIn);
      console.log('   - User data:', user);

      setIsLoggedIn(loggedIn);
      setUserData(user);
    } catch (error) {
      console.error('❌ Error checking auth status:', error);
      setIsLoggedIn(false);
      setUserData(null);
    }
  };

  const fetchPosts = async () => {
    try {
      setIsLoading(true);
      
      const user = await AuthService.getUserData();
      let response;

      if (user && user.userType === 'company') {
        console.log('🔄 COMPANY USER: Fetching only company posts');
        response = await ApiService.getCompanyPosts();
      } else {
        console.log('🔄 REGULAR USER: Fetching all posts');
        response = await ApiService.getPosts();
      }

      if (response.status === 200) {
        const postsData = response.data.map(post => Post.fromJson(post));
        setPosts(postsData);
        console.log(`✅ Fetched ${postsData.length} posts`);
      }
    } catch (error) {
      console.error('❌ Error fetching posts:', error);
      showToast('Error loading posts', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLike = async (post) => {
    if (!isLoggedIn) {
      showToast('Please login to like posts', 'warning');
      return;
    }

    try {
      const response = await ApiService.likePost(post.id);
      if (response.status === 200) {
        showToast('Post liked!', 'success');
        fetchPosts();
      }
    } catch (error) {
      console.error('Error liking post:', error);
      showToast(error.response?.data?.message || 'Failed to like post', 'error');
    }
  };

  const handleOpenIdeaDialog = (post) => {
    if (!isLoggedIn) {
      showToast('Please login to submit ideas', 'warning');
      return;
    }
    setSelectedPost(post);
    setIdeaText('');
    setShowIdeaDialog(true);
  };

  const handleSubmitIdea = async () => {
    if (!ideaText.trim()) {
      showToast('Please enter an idea', 'error');
      return;
    }

    try {
      const response = await ApiService.submitIdea(selectedPost.id, ideaText);
      if (response.status === 200) {
        showToast('Idea submitted successfully!', 'success');
        setShowIdeaDialog(false);
        setIdeaText('');
        fetchPosts();
      }
    } catch (error) {
      console.error('Error submitting idea:', error);
      showToast(error.response?.data?.message || 'Failed to submit idea', 'error');
    }
  };

  const handleShare = (post) => {
    const shareText = `Check out this post from ${post.companyName}: ${post.description}`;
    if (navigator.share) {
      navigator.share({
        title: 'InnoConnect Post',
        text: shareText
      });
    } else {
      navigator.clipboard.writeText(shareText);
      showToast('Link copied to clipboard!', 'success');
    }
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm('Are you sure you want to delete this post?')) {
      return;
    }

    try {
      const response = await ApiService.deletePost(postId);
      if (response.status === 200) {
        showToast('Post deleted successfully!', 'success');
        fetchPosts();
      }
    } catch (error) {
      console.error('Error deleting post:', error);
      showToast(error.response?.data?.message || 'Failed to delete post', 'error');
    }
  };

  const handleCreatePost = async () => {
    if (!postDescription.trim() || !postImage) {
      showToast('Please provide description and image', 'error');
      return;
    }

    try {
      const formData = new FormData();
      formData.append('description', postDescription);
      formData.append('image', postImage);

      const response = await ApiService.createPost(formData);
      if (response.status === 201) {
        showToast('Post created successfully!', 'success');
        setShowCreatePost(false);
        setPostDescription('');
        setPostImage(null);
        fetchPosts();
      }
    } catch (error) {
      console.error('Error creating post:', error);
      showToast(error.response?.data?.message || 'Failed to create post', 'error');
    }
  };

  const handleNavigation = (index) => {
    setCurrentIndex(index);
    if (index === 0) {
      // Home
    } else if (index === 1) {
      // Profile
      navigate('/profile');
    } else if (index === 2) {
      // Logout
      handleLogout();
    }
  };

  const handleLogout = async () => {
    await AuthService.logout();
    setIsLoggedIn(false);
    setUserData(null);
    showToast('Logged out successfully', 'info');
    setTimeout(() => navigate('/overview'), 500);
  };

  const handleSelectWinners = (post) => {
    setSelectedPost(post);
    setSelectedWinners({ first: null, second: null, third: null });
    setShowWinnersDialog(true);
  };

  const handleWinnerSelection = (position, ideaId) => {
    setSelectedWinners(prev => ({
      ...prev,
      [position]: ideaId
    }));
  };

  const handleSubmitWinners = async () => {
    try {
      console.log('Selected winners:', selectedWinners);
      console.log('Selected post:', selectedPost);
      
      if (!selectedWinners.first) {
        showToast('Please select at least the first place winner', 'warning');
        return;
      }

      // Check for duplicates if more than one winner is selected
      const selectedIds = [selectedWinners.first, selectedWinners.second, selectedWinners.third].filter(Boolean);
      if (new Set(selectedIds).size !== selectedIds.length) {
        showToast('Winners must be different users', 'warning');
        return;
      }

      console.log('Calling API with:', {
        postId: selectedPost.id,
        first: selectedWinners.first,
        second: selectedWinners.second,
        third: selectedWinners.third
      });

      const response = await ApiService.selectWinners(
        selectedPost.id,
        selectedWinners.first,
        selectedWinners.second,
        selectedWinners.third
      );

      if (response.status === 200) {
        showToast('Winners selected successfully!', 'success');
        setShowWinnersDialog(false);
        setSelectedWinners({ first: null, second: null, third: null });
        fetchPosts();
      }
    } catch (error) {
      console.error('Error selecting winners:', error);
      console.error('Error response:', error.response?.data);
      showToast(error.response?.data?.message || 'Failed to select winners', 'error');
    }
  };

  const canDeletePost = (post) => {
    return isLoggedIn && userData?.userType === 'company' && post.companyId === userData?.companyId;
  };

  return (
    <div className="posts-screen">
      {ToastComponent}
      <div className="app-bar">
        <h1>InnoConnect</h1>
        <div className="app-bar-actions">
          {isLoggedIn && userData?.userType === 'company' && (
            <button
              className="create-post-btn"
              onClick={() => setShowCreatePost(true)}
            >
              <FontAwesomeIcon icon={faPlus} /> Create Post
            </button>
          )}
          {!isLoggedIn && (
            <button
              className="login-btn"
              onClick={() => navigate('/login')}
            >
              Login
            </button>
          )}
          {themeToggle && (
            <button onClick={themeToggle.toggleTheme} className="theme-toggle-button">
              Switch to {themeToggle.theme === 'light' ? 'Dark' : 'Light'} Mode
            </button>
          )}
        </div>
      </div>

      <div className="posts-container">
        {isLoading ? (
          <div className="loading">Loading...</div>
        ) : posts.length === 0 ? (
          <div className="no-posts">
            <p>No posts available</p>
            {isLoggedIn && userData?.userType === 'company' && (
              <button onClick={() => setShowCreatePost(true)}>
                Create First Post
              </button>
            )}
          </div>
        ) : (
          posts.map(post => (
            <PostCard
              key={post.id}
              post={post}
              onLike={() => handleLike(post)}
              onIdea={() => handleOpenIdeaDialog(post)}
              onShare={() => handleShare(post)}
              onDelete={() => handleDeletePost(post.id)}
              canDelete={canDeletePost(post)}
              onSelectWinners={() => handleSelectWinners(post)}
              onRefresh={fetchPosts}
            />
          ))
        )}
      </div>

      {isLoggedIn && <BottomNavBar currentIndex={currentIndex} onNavigate={handleNavigation} />}

      {/* Create Post Dialog */}
      {showCreatePost && (
        <div className="modal-overlay" onClick={() => setShowCreatePost(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Create New Post</h2>
              <button className="close-btn" onClick={() => setShowCreatePost(false)}>
                <FontAwesomeIcon icon={faTimes} />
              </button>
            </div>
            <textarea
              placeholder="Post description"
              value={postDescription}
              onChange={(e) => setPostDescription(e.target.value)}
              className="modal-textarea"
              rows="5"
            />
            <label className="file-input-label">
              <FontAwesomeIcon icon={faImage} />
              {postImage ? postImage.name : 'Choose image'}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setPostImage(e.target.files[0])}
                className="modal-file-input"
                style={{ display: 'none' }}
              />
            </label>
            <div className="modal-buttons">
              <button onClick={handleCreatePost} className="btn btn-primary">
                <FontAwesomeIcon icon={faPaperPlane} /> Create
              </button>
              <button onClick={() => setShowCreatePost(false)} className="btn btn-secondary">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Idea Dialog */}
      {showIdeaDialog && (
        <div className="modal-overlay" onClick={() => setShowIdeaDialog(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Submit Your Idea</h2>
              <button className="close-btn" onClick={() => setShowIdeaDialog(false)}>
                <FontAwesomeIcon icon={faTimes} />
              </button>
            </div>
            <p>For: {selectedPost?.companyName}</p>
            <textarea
              placeholder="Enter your innovative idea..."
              value={ideaText}
              onChange={(e) => setIdeaText(e.target.value)}
              className="modal-textarea"
              rows="5"
            />
            <div className="modal-buttons">
              <button onClick={handleSubmitIdea} className="btn btn-primary">
                <FontAwesomeIcon icon={faPaperPlane} /> Submit
              </button>
              <button onClick={() => setShowIdeaDialog(false)} className="btn btn-secondary">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Winners Selection Dialog */}
      {showWinnersDialog && selectedPost && (
        <div className="modal-overlay" onClick={() => setShowWinnersDialog(false)}>
          <div className="modal-content winners-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>🏆 Select Top 3 Winners</h2>
              <button className="close-btn" onClick={() => setShowWinnersDialog(false)}>
                <FontAwesomeIcon icon={faTimes} />
              </button>
            </div>
            <p>Select winners for: {selectedPost?.companyName}</p>
            
            <div className="winner-selection-section">
              <h4>🥇 First Place</h4>
              <select 
                value={selectedWinners.first || ''} 
                onChange={(e) => handleWinnerSelection('first', e.target.value)}
                className="winner-select"
              >
                <option value="">Select 1st place winner...</option>
                {selectedPost.ideas.map(idea => (
                  <option key={idea._id} value={idea._id}>
                    {idea.userName} - {idea.idea.substring(0, 50)}...
                  </option>
                ))}
              </select>

              <h4>🥈 Second Place (Optional)</h4>
              <select 
                value={selectedWinners.second || ''} 
                onChange={(e) => handleWinnerSelection('second', e.target.value)}
                className="winner-select"
              >
                <option value="">No winner for 2nd place</option>
                {selectedPost.ideas.map(idea => (
                  <option key={idea._id} value={idea._id}>
                    {idea.userName} - {idea.idea.substring(0, 50)}...
                  </option>
                ))}
              </select>

              <h4>🥉 Third Place (Optional)</h4>
              <select 
                value={selectedWinners.third || ''} 
                onChange={(e) => handleWinnerSelection('third', e.target.value)}
                className="winner-select"
              >
                <option value="">No winner for 3rd place</option>
                {selectedPost.ideas.map(idea => (
                  <option key={idea._id} value={idea._id}>
                    {idea.userName} - {idea.idea.substring(0, 50)}...
                  </option>
                ))}
              </select>
            </div>

            <div className="modal-buttons">
              <button onClick={handleSubmitWinners} className="btn btn-primary">
                Confirm Winner(s)
              </button>
              <button onClick={() => setShowWinnersDialog(false)} className="btn btn-secondary">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PostsScreen;
