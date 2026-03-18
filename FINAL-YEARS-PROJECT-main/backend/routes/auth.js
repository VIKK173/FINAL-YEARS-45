const express = require('express');
const router = express.Router();
const { validate, validateSignup, validateLogin, validateGoogleLogin } = require('../validators/authValidator');
const { 
  signup, 
  login, 
  googleLogin, 
  getMe, 
  logout, 
  refreshToken 
} = require('../controllers/authController');

/**
 * Authentication Routes
 * All routes for user authentication and authorization
 */

/**
 * @route   POST /api/auth/signup
 * @desc    Register a new user
 * @access  Public
 */
router.post('/signup', validate(validateSignup), signup);

/**
 * @route   POST /api/auth/login
 * @desc    Login user with email and password
 * @access  Public
 */
router.post('/login', validate(validateLogin), login);

/**
 * @route   POST /api/auth/google-login
 * @desc    Login or signup using Google OAuth
 * @access  Public
 */
router.post('/google-login', validate(validateGoogleLogin), googleLogin);

/**
 * @route   GET /api/auth/me
 * @desc    Get current user profile
 * @access  Private (requires authentication)
 */
router.get('/me', getMe);

/**
 * @route   POST /api/auth/logout
 * @desc    Logout user and clear refresh token
 * @access  Private (requires authentication)
 */
router.post('/logout', logout);

/**
 * @route   POST /api/auth/refresh
 * @desc    Refresh access token using refresh token
 * @access  Public (requires valid refresh token)
 */
router.post('/refresh', refreshToken);

module.exports = router;
