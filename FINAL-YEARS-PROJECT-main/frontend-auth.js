// Backend API Configuration
const API_BASE_URL = 'http://localhost:5000/api';

// Store JWT token in localStorage
let authToken = localStorage.getItem('servicehub_token');

/**
 * Make API requests with authentication
 */
async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const defaultOptions = {
    headers: {
      'Content-Type': 'application/json',
    },
  };

  // Add authorization header if token exists
  if (authToken) {
    defaultOptions.headers.Authorization = `Bearer ${authToken}`;
  }

  const config = {
    ...defaultOptions,
    ...options,
    headers: {
      ...defaultOptions.headers,
      ...options.headers,
    },
  };

  try {
    const response = await fetch(url, config);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'API request failed');
    }

    return data;
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
}

/**
 * User Registration
 */
async function registerUser(userData) {
  try {
    const response = await apiRequest('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(userData),
    });

    // Store token and user data
    if (response.data?.token) {
      authToken = response.data.token;
      localStorage.setItem('servicehub_token', authToken);
      localStorage.setItem('servicehub_user', JSON.stringify(response.data.user));
    }

    return response;
  } catch (error) {
    throw error;
  }
}

/**
 * User Login
 */
async function loginUser(credentials) {
  try {
    const response = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });

    // Store token and user data
    if (response.data?.token) {
      authToken = response.data.token;
      localStorage.setItem('servicehub_token', authToken);
      localStorage.setItem('servicehub_user', JSON.stringify(response.data.user));
    }

    return response;
  } catch (error) {
    throw error;
  }
}

/**
 * Google Login
 */
async function loginWithGoogle(tokenId) {
  try {
    const response = await apiRequest('/auth/google-login', {
      method: 'POST',
      body: JSON.stringify({ tokenId }),
    });

    // Store token and user data
    if (response.data?.token) {
      authToken = response.data.token;
      localStorage.setItem('servicehub_token', authToken);
      localStorage.setItem('servicehub_user', JSON.stringify(response.data.user));
    }

    return response;
  } catch (error) {
    throw error;
  }
}

/**
 * Get Current User Profile
 */
async function getCurrentUser() {
  try {
    const response = await apiRequest('/auth/me');
    return response;
  } catch (error) {
    throw error;
  }
}

/**
 * Logout User
 */
function logoutUser() {
  authToken = null;
  localStorage.removeItem('servicehub_token');
  localStorage.removeItem('servicehub_user');
}

/**
 * Get Stored User Data
 */
function getStoredUser() {
  const userStr = localStorage.getItem('servicehub_user');
  return userStr ? JSON.parse(userStr) : null;
}

/**
 * Check if User is Logged In
 */
function isLoggedIn() {
  return !!authToken && !!getStoredUser();
}
