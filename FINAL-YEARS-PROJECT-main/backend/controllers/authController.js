const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const { 
  ValidationError, 
  AuthenticationError, 
  ConflictError,
  catchAsync 
} = require('../utils/errorHandler');
const logger = require('../utils/logger');

/**
 * Authentication Controller
 * Handles all authentication-related business logic
 */

/**
 * Generate JWT Token
 * @param {string} userId - User ID
 * @returns {string} - JWT token
 */
const generateToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE }
  );
};

/**
 * Generate Refresh Token
 * @param {string} userId - User ID
 * @returns {string} - Refresh token
 */
const generateRefreshToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRE }
  );
};

/**
 * Send token response
 * @param {Object} user - User object
 * @param {Object} res - Express response object
 * @param {number} statusCode - HTTP status code
 * @param {string} message - Response message
 */
const sendTokenResponse = (user, res, statusCode = 200, message = 'Success') => {
  const token = generateToken(user._id);
  const refreshToken = generateRefreshToken(user._id);
  
  // Remove password from user object
  const userResponse = user.getPublicProfile();
  
  // Set refresh token in HTTP-only cookie (more secure)
  const cookieOptions = {
    expires: new Date(
      Date.now() + (process.env.JWT_REFRESH_EXPIRE || '30d').split('d')[0] * 24 * 60 * 60 * 1000
    ),
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
  };

  res.cookie('refreshToken', refreshToken, cookieOptions);

  logger.auth('User authenticated', user._id, { 
    email: user.email, 
    method: 'jwt' 
  });

  res.status(statusCode).json({
    success: true,
    message,
    data: {
      user: userResponse,
      token,
      refreshToken,
    },
  });
};

/**
 * User Registration
 * POST /api/auth/signup
 */
const signup = catchAsync(async (req, res, next) => {
  const { name, email, password, phone } = req.body;

  logger.info('User signup attempt', { email, phone });

  // Check if user already exists
  const existingUser = await User.findOne({ 
    $or: [{ email }, { phone }] 
  });

  if (existingUser) {
    if (existingUser.email === email) {
      logger.security('Duplicate signup attempt with existing email', { email });
      throw new ConflictError('User with this email already exists');
    }
    if (existingUser.phone === phone) {
      logger.security('Duplicate signup attempt with existing phone', { phone });
      throw new ConflictError('User with this phone number already exists');
    }
  }

  // Create new user
  const user = new User({
    name: name.trim(),
    email: email.toLowerCase().trim(),
    password,
    phone: phone ? phone.trim() : undefined,
  });

  await user.save();

  logger.auth('User registered successfully', user._id, { 
    email: user.email, 
    phone: user.phone 
  });

  sendTokenResponse(user, res, 201, 'User registered successfully');
});

/**
 * User Login
 * POST /api/auth/login
 */
const login = catchAsync(async (req, res, next) => {
  const { email, password } = req.body;

  logger.info('User login attempt', { email });

  // Find user and include password for comparison
  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  
  if (!user) {
    logger.security('Login attempt with non-existent email', { email });
    throw new AuthenticationError('Invalid email or password');
  }

  // Check if user signed up with Google (no password)
  if (!user.password) {
    logger.security('Password login attempt for Google user', { 
      userId: user._id, 
      email: user.email 
    });
    throw new AuthenticationError('This account uses Google login. Please use Google to sign in.');
  }

  // Check if user is active
  if (!user.isActive) {
    logger.security('Login attempt for inactive user', { 
      userId: user._id, 
      email: user.email 
    });
    throw new AuthenticationError('Account is deactivated. Please contact support.');
  }

  // Compare passwords
  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    logger.security('Invalid password attempt', { 
      userId: user._id, 
      email: user.email 
    });
    throw new AuthenticationError('Invalid email or password');
  }

  // Update last login
  user.lastLogin = new Date();
  await user.save();

  logger.auth('User logged in successfully', user._id, { 
    email: user.email 
  });

  sendTokenResponse(user, res, 200, 'Login successful');
});

/**
 * Google OAuth Login
 * POST /api/auth/google-login
 */
const googleLogin = catchAsync(async (req, res, next) => {
  const { tokenId } = req.body;

  logger.info('Google login attempt', { tokenId: tokenId.substring(0, 10) + '...' });

  if (!tokenId) {
    throw new ValidationError('Google token is required');
  }

  // Verify Google token
  const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
  
  let ticket;
  try {
    ticket = await client.verifyIdToken({
      idToken: tokenId,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
  } catch (error) {
    logger.security('Invalid Google token', { error: error.message });
    throw new AuthenticationError('Invalid Google token');
  }

  const { email, name, picture, sub: googleId, email_verified } = ticket.getPayload();

  if (!email_verified) {
    logger.security('Unverified Google email attempt', { email });
    throw new AuthenticationError('Please verify your Google email address');
  }

  // Check if user exists
  let user = await User.findOne({ 
    $or: [{ email }, { googleId }] 
  });

  if (!user) {
    // Create new user with Google data
    user = new User({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      googleId,
      avatar: picture,
      isEmailVerified: true,
    });
    await user.save();

    logger.auth('New user created via Google', user._id, { 
      email: user.email, 
      googleId 
    });
  } else if (!user.googleId) {
    // User exists with email but not Google ID - link Google account
    user.googleId = googleId;
    user.avatar = picture;
    user.isEmailVerified = true;
    await user.save();

    logger.auth('Google account linked to existing user', user._id, { 
      email: user.email, 
      googleId 
    });
  } else {
    // Update avatar if it has changed
    if (picture !== user.avatar) {
      user.avatar = picture;
      await user.save();
    }
  }

  // Check if user is active
  if (!user.isActive) {
    logger.security('Google login attempt for inactive user', { 
      userId: user._id, 
      email: user.email 
    });
    throw new AuthenticationError('Account is deactivated. Please contact support.');
  }

  // Update last login
  user.lastLogin = new Date();
  await user.save();

  logger.auth('User logged in via Google successfully', user._id, { 
    email: user.email 
  });

  sendTokenResponse(user, res, 200, 'Google login successful');
});

/**
 * Get Current User Profile
 * GET /api/auth/me
 */
const getMe = catchAsync(async (req, res, next) => {
  const user = req.user;

  logger.database('findOne', 'users', { 
    userId: user._id, 
    operation: 'getProfile' 
  });

  res.status(200).json({
    success: true,
    message: 'User profile retrieved successfully',
    data: {
      user: user.getPublicProfile(),
    },
  });
});

/**
 * Logout User
 * POST /api/auth/logout
 */
const logout = catchAsync(async (req, res, next) => {
  // Clear refresh token cookie
  res.cookie('refreshToken', 'none', {
    expires: new Date(Date.now() + 10 * 1000),
    httpOnly: true,
  });

  logger.auth('User logged out', req.user?._id);

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});

/**
 * Refresh Token
 * POST /api/auth/refresh
 */
const refreshToken = catchAsync(async (req, res, next) => {
  const { refreshToken } = req.cookies;

  if (!refreshToken) {
    throw new AuthenticationError('No refresh token provided');
  }

  // Verify refresh token
  const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  
  // Find user
  const user = await User.findById(decoded.userId);
  if (!user || !user.isActive) {
    throw new AuthenticationError('Invalid refresh token');
  }

  // Generate new access token
  const token = generateToken(user._id);

  logger.auth('Token refreshed', user._id);

  res.status(200).json({
    success: true,
    message: 'Token refreshed successfully',
    data: {
      token,
    },
  });
});

module.exports = {
  signup,
  login,
  googleLogin,
  getMe,
  logout,
  refreshToken,
};
