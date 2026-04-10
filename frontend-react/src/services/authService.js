// AuthService - handles authentication and local storage
class AuthService {
  static TOKEN_KEY = 'auth_token';
  static USER_DATA_KEY = 'user_data';

  // Save token to localStorage
  static async saveToken(token) {
    localStorage.setItem(this.TOKEN_KEY, token);
  }

  // Get token from localStorage
  static async getToken() {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  // Save user data to localStorage
  static async saveUserData(userData) {
    localStorage.setItem(this.USER_DATA_KEY, JSON.stringify(userData));
  }

  // Get user data from localStorage
  static async getUserData() {
    const data = localStorage.getItem(this.USER_DATA_KEY);
    return data ? JSON.parse(data) : null;
  }

  // Check if user is logged in
  static async isLoggedIn() {
    const token = await this.getToken();
    return token !== null && token !== '';
  }

  // Logout - clear all stored data
  static async logout() {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_DATA_KEY);
  }

  // Clear all auth data
  static async clearAll() {
    await this.logout();
  }
}

export default AuthService;
