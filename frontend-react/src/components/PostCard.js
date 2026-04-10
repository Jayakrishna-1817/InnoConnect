import React, { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHeart, faLightbulb, faShare, faTrash, faEye, faEyeSlash, faTrophy, faTimes } from '@fortawesome/free-solid-svg-icons';
import { faHeart as faHeartRegular, faTrashCan } from '@fortawesome/free-regular-svg-icons';
import ApiService from '../services/apiService';
import './PostCard.css';

const PostCard = ({ post, onLike, onIdea, onShare, onDelete, canDelete, onViewIdeas, onSelectWinners, onRefresh }) => {
  const [showIdeas, setShowIdeas] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const toggleIdeas = () => {
    setShowIdeas(!showIdeas);
    if (!showIdeas && onViewIdeas) {
      onViewIdeas(post);
    }
  };

  const toggleModal = () => {
    setIsModalOpen(!isModalOpen);
  };

  const handleIdeaLike = async (ideaId, event) => {
    event.stopPropagation();
    try {
      const response = await ApiService.likeIdea(post.id, ideaId);
      if (response.status === 200) {
        if (onRefresh) onRefresh();
      }
    } catch (error) {
      console.error('Error liking idea:', error);
    }
  };

  const handleDeleteIdea = async (ideaId, event) => {
    event.stopPropagation();
    if (!window.confirm('Delete this idea?')) return;
    try {
      const response = await ApiService.deleteIdea(post.id, ideaId);
      if (response.status === 200) {
        if (onRefresh) onRefresh();
      }
    } catch (error) {
      console.error('Error deleting idea:', error);
    }
  };

  return (
    <div className="post-card">
      {post.imageUrl && (
        <>
          <img
            src={ApiService.getPostImageUrl(post.imageUrl)}
            alt="Post"
            className="post-image"
            onClick={toggleModal}
            title="View full image"
            onError={(e) => {
              e.target.style.display = 'none';
            }}
          />
          
          {isModalOpen && (
            <div className="image-modal-overlay" onClick={toggleModal}>
              <div className="image-modal-content" onClick={(e) => e.stopPropagation()}>
                <button className="modal-close-btn" onClick={toggleModal}>
                  <FontAwesomeIcon icon={faTimes} />
                </button>
                <img
                  src={ApiService.getPostImageUrl(post.imageUrl)}
                  alt="Full size"
                  className="full-modal-image"
                />
              </div>
            </div>
          )}
        </>
      )}

      <div className="post-content">
        <h3 className="company-name">{post.companyName}</h3>
        <p className="post-description">{post.description}</p>

        <div className="post-stats">
          <span className="stat">
            <FontAwesomeIcon icon={faHeart} className="stat-icon" />
            <span className="stat-label">Likes:</span> {post.likes.length}
          </span>
          <span
            className="stat stat-clickable"
            onClick={post.ideas.length > 0 ? toggleIdeas : null}
            title={post.ideas.length > 0 ? 'Click to view ideas' : 'No ideas yet'}
          >
            <FontAwesomeIcon icon={faLightbulb} className="stat-icon" />
            <span className="stat-label">Ideas:</span> {post.ideas.length}
          </span>
        </div>

        {/* Winners Section */}
        {post.winners && post.winners.first && (
          <div className="winners-display-section">
            <h4>🏆 Contest Winners</h4>
            <div className="winners-podium">
              <div className="winner-card first-place">
                <div className="winner-rank">🥇</div>
                <div className="winner-place">1st Place</div>
                <div className="winner-name">{post.winners.first.userName}</div>
                <div className="winner-idea">{post.winners.first.ideaText}</div>
              </div>
              {post.winners.second && post.winners.second.userName && (
                <div className="winner-card second-place">
                  <div className="winner-rank">🥈</div>
                  <div className="winner-place">2nd Place</div>
                  <div className="winner-name">{post.winners.second.userName}</div>
                  <div className="winner-idea">{post.winners.second.ideaText}</div>
                </div>
              )}
              {post.winners.third && post.winners.third.userName && (
                <div className="winner-card third-place">
                  <div className="winner-rank">🥉</div>
                  <div className="winner-place">3rd Place</div>
                  <div className="winner-name">{post.winners.third.userName}</div>
                  <div className="winner-idea">{post.winners.third.ideaText}</div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Ideas Section */}
        {showIdeas && (
          <div className="ideas-section">
            <div className="ideas-header">
              <h4>Submitted Ideas</h4>
              {canDelete &&
                post.ideas.length >= 3 &&
                !(post.winners && post.winners.first && post.winners.first.userId) && (
                  <button
                    onClick={onSelectWinners}
                    className="select-winners-btn"
                    title="Select top 3 winners"
                  >
                    <FontAwesomeIcon icon={faTrophy} /> Select Winners
                  </button>
                )}
            </div>
            {post.ideas.length > 0 ? (
              [...post.ideas]
                .sort((a, b) => (b.ideaLikesCount || 0) - (a.ideaLikesCount || 0))
                .map((idea, index) => (
                  <div key={idea._id || index} className="idea-item">
                    <div className="idea-header">
                      <span className="idea-author">{idea.userName || 'Anonymous'}</span>
                      <span className="idea-date">
                        {new Date(idea.createdAt || idea.submittedAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="idea-text">{idea.idea}</p>
                    <div className="idea-footer">
                      <button
                        className="idea-like-btn"
                        onClick={(e) => handleIdeaLike(idea._id, e)}
                        title="Like this idea"
                      >
                        <FontAwesomeIcon icon={faHeartRegular} className="idea-heart-icon" />
                        <span className="idea-like-count">{idea.ideaLikesCount || 0}</span>
                      </button>
                      {canDelete && (
                        <button
                          className="idea-delete-btn"
                          onClick={(e) => handleDeleteIdea(idea._id, e)}
                          title="Remove this idea"
                        >
                          <FontAwesomeIcon icon={faTrashCan} />
                        </button>
                      )}
                    </div>
                  </div>
                ))
            ) : (
              <p className="no-ideas-message">No ideas submitted yet. Be the first!</p>
            )}
          </div>
        )}
      </div>

      <div className="post-actions">
        <button onClick={onLike} className="action-btn like-btn" title="Like this post">
          <FontAwesomeIcon icon={faHeart} /> Like
        </button>
        <button onClick={onIdea} className="action-btn idea-btn" title="Submit your idea">
          <FontAwesomeIcon icon={faLightbulb} /> Submit Idea
        </button>
        {post.ideas.length > 0 && (
          <button onClick={toggleIdeas} className="action-btn view-btn" title="View all ideas">
            <FontAwesomeIcon icon={showIdeas ? faEyeSlash : faEye} />{' '}
            {showIdeas ? 'Hide' : 'View'}
          </button>
        )}
        <button onClick={onShare} className="action-btn share-btn" title="Share this post">
          <FontAwesomeIcon icon={faShare} /> Share
        </button>
        {canDelete && (
          <button onClick={onDelete} className="action-btn delete-btn" title="Delete this post">
            <FontAwesomeIcon icon={faTrash} /> Delete
          </button>
        )}
      </div>
    </div>
  );
};

export default PostCard;
