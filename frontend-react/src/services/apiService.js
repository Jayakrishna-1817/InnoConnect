import axios from 'axios';
import AuthService from './authService';

const BASE_URL = 'http://localhost:5000';

class ApiService {
  // Generic GET request
  static async get(endpoint) {
    try {
      const token = await AuthService.getToken();
      const headers = {
        'Content-Type': 'application/json',
      };
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      console.log(`GET Request to: ${BASE_URL}${endpoint}`);
      console.log('Headers:', headers);

      const response = await axios.get(`${BASE_URL}${endpoint}`, { headers });
      
      console.log(`GET Response status: ${response.status}`);
      console.log(`GET Response data:`, response.data);

      return response;
    } catch (error) {
      console.error('GET Request error:', error);
      throw error;
    }
  }

  // Generic POST request
  static async post(endpoint, data) {
    try {
      const token = await AuthService.getToken();
      const headers = {
        'Content-Type': 'application/json',
      };
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      console.log(`POST Request to: ${BASE_URL}${endpoint}`);
      console.log('Headers:', headers);
      console.log('Body:', data);

      const response = await axios.post(`${BASE_URL}${endpoint}`, data, { headers });
      
      console.log(`POST Response status: ${response.status}`);
      console.log(`POST Response data:`, response.data);

      return response;
    } catch (error) {
      console.error('POST Request error:', error);
      throw error;
    }
  }

  // POST request with image/file upload
  static async postWithImage(endpoint, formData) {
    try {
      const token = await AuthService.getToken();
      const headers = {
        'Content-Type': 'multipart/form-data',
      };
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      console.log(`Multipart POST to: ${BASE_URL}${endpoint}`);

      const response = await axios.post(`${BASE_URL}${endpoint}`, formData, { headers });
      
      console.log(`Multipart response status: ${response.status}`);
      console.log(`Multipart response data:`, response.data);

      return response;
    } catch (error) {
      console.error('Multipart request error:', error);
      throw error;
    }
  }

  // Generic PUT request
  static async put(endpoint, data) {
    try {
      const token = await AuthService.getToken();
      const headers = {
        'Content-Type': 'application/json',
      };
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await axios.put(`${BASE_URL}${endpoint}`, data, { headers });
      
      console.log(`PUT Response status: ${response.status}`);
      return response;
    } catch (error) {
      console.error('PUT Request error:', error);
      throw error;
    }
  }

  // Generic DELETE request
  static async delete(endpoint) {
    try {
      const token = await AuthService.getToken();
      const headers = {
        'Content-Type': 'application/json',
      };
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await axios.delete(`${BASE_URL}${endpoint}`, { headers });
      
      console.log(`DELETE Response status: ${response.status}`);
      return response;
    } catch (error) {
      console.error('DELETE Request error:', error);
      throw error;
    }
  }

  // Generic PATCH request
  static async patch(endpoint, data) {
    try {
      const token = await AuthService.getToken();
      const headers = {
        'Content-Type': 'application/json',
      };
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      console.log(`PATCH Request to: ${BASE_URL}${endpoint}`);
      const response = await axios.patch(`${BASE_URL}${endpoint}`, data, { headers });
      
      console.log(`PATCH Response status: ${response.status}`);
      return response;
    } catch (error) {
      console.error('PATCH Request error:', error);
      throw error;
    }
  }

  // Specific API calls
  static async getPosts() {
    return this.get('/api/posts');
  }

  static async getCompanyPosts() {
    console.log('🔄 Getting company-specific posts...');
    return this.get('/api/posts/my-posts');
  }

  static async createPost(formData) {
    return this.postWithImage('/api/posts', formData);
  }

  static async deletePost(postId) {
    return this.delete(`/api/posts/${postId}`);
  }

  static async likePost(postId) {
    return this.post(`/api/posts/${postId}/like`, {});
  }

  static async submitIdea(postId, idea) {
    return this.post(`/api/posts/${postId}/ideas`, { idea });
  }

  static async updateIdea(postId, ideaId, idea) {
    return this.put(`/api/posts/${postId}/ideas/${ideaId}`, { idea });
  }

  static async deleteIdea(postId, ideaId) {
    return this.delete(`/api/posts/${postId}/ideas/${ideaId}`);
  }

  static async likeIdea(postId, ideaId) {
    return this.post(`/api/posts/${postId}/ideas/${ideaId}/like`, {});
  }

  static async selectWinners(postId, firstPlaceIdeaId, secondPlaceIdeaId, thirdPlaceIdeaId) {
    return this.post(`/api/posts/${postId}/select-winners`, {
      firstPlaceIdeaId,
      secondPlaceIdeaId,
      thirdPlaceIdeaId
    });
  }

  static async getProfile() {
    return this.get('/api/users/profile');
  }

  static getProfilePhotoUrl(userId) {
    return `${BASE_URL}/api/users/${userId}/photo`;
  }

  static getPostImageUrl(imageUrl) {
    return `${BASE_URL}${imageUrl}`;
  }
}

export default ApiService;
