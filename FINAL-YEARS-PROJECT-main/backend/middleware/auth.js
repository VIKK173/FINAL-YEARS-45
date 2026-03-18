const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { AuthenticationError, AuthorizationError } = require('../utils/errorHandler');
const logger = require('../utils/logger');

/**
 * Authentication Middleware
 * Protects routes by verifying JWT token
 */
const authenticate = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.header('Authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      logger.security('Authentication attempt without token', { 
        ip: req.ip, 
        url: req.originalUrl 
      });
      throw new AuthenticationError('Access denied. No token provided.');
    }

    // Extract token from "Bearer <token>"
    const token = authHeader.substring(7);

    // Verify token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        logger.security('Expired token used', { 
          ip: req.ip, 
          url: req.originalUrl,
          error: error.message 
        });
        throw new AuthenticationError('Token expired. Please log in again.');
      }
      if (error.name === 'JsonWebTokenError') {
        logger.security('Invalid token used', { 
          ip: req.ip, 
          url: req.originalUrl,
          error: error.message 
        });
        throw new AuthenticationError('Invalid token. Please log in again.');
      }
      throw new AuthenticationError('Token verification failed.');
    }
    
    // Find user by ID
    const user = await User.findById(decoded.userId);
    if (!user) {
      logger.security('Token with non-existent user ID', { 
        userId: decoded.userId,
        ip: req.ip 
      });
      throw new AuthenticationError('Invalid token. User not found.');
    }

    if (!user.isActive) {
      logger.security('Access attempt by inactive user', { 
        userId: user._id,
        email: user.email,
        ip: req.ip 
      });
      throw new AuthenticationError('Account is deactivated. Please contact support.');
    }

    // Check if password was changed after token was issued
    if (user.passwordChangedAt && decoded.iat < user.passwordChangedAt.getTime() / 1000) {
      logger.security('Token used after password change', { 
        userId: user._id,
        email: user.email,
        ip: req.ip 
      });
      throw new AuthenticationError('User recently changed password. Please log in again.');
    }

    // Add user and token info to request object
    req.user = user;
    req.token = {
      iat: decoded.iat,
      exp: decoded.exp,
    };

    logger.auth('Authentication successful', user._id, { 
      ip: req.ip, 
      url: req.originalUrl 
    });

    next();

  } catch (error) {
    next(error);
  }
};

/**
 * Optional Authentication Middleware
 * Attaches user to request if token is valid, but doesn't throw error if no token
 */
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.header('Authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId);
    
    if (user && user.isActive) {
      req.user = user;
      req.token = {
        iat: decoded.iat,
        exp: decoded.exp,
      };
    }
  } catch (error) {
    // Silently ignore errors for optional auth
    logger.debug('Optional auth failed', { error: error.message });
  }
  
  next();
};

/**
 * Authorization Middleware
 * Checks if user has required role or permissions
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      logger.security('Authorization check without authentication', { 
        ip: req.ip, 
        url: req.originalUrl 
      });
      throw new AuthenticationError('Authentication required.');
    }

    if (!roles.includes(req.user.role)) {
      logger.security('Unauthorized access attempt', { 
        userId: req.user._id,
        userRole: req.user.role,
        requiredRoles: roles,
        ip: req.ip,
        url: req.originalUrl 
      });
      throw new AuthorizationError('Access denied. Insufficient permissions.');
    }

    logger.auth('Authorization successful', req.user._id, { 
      roles, 
      ip: req.ip, 
      url: req.originalUrl 
    });

    next();
  };
};

/**
 * Resource Owner Middleware
 * Ensures user can only access their own resources
 */
const resourceOwner = (resourceUserIdField = 'userId') => {
  return (req, res, next) => {
    if (!req.user) {
      throw new AuthenticationError('Authentication required.');
    }

    const resourceUserId = req.params[resourceUserIdField] || req.body[resourceUserIdField] || req.query[resourceUserIdField];
    
    if (resourceUserId && resourceUserId !== req.user._id.toString()) {
      logger.security('Unauthorized resource access attempt', { 
        userId: req.user._id,
        targetUserId: resourceUserId,
        ip: req.ip,
        url: req.originalUrl 
      });
      throw new AuthorizationError('Access denied. You can only access your own resources.');
    }

    next();
  };
};

/**
 * Rate Limiting for Auth Routes
 */
const authRateLimit = (req, res, next) => {
  // This would typically use express-rate-limit
  // For now, we'll just log the attempt
  logger.auth('Auth route accessed', null, { 
    ip: req.ip, 
    url: req.originalUrl,
    userAgent: req.get('User-Agent')
  });
  next();
};

module.exports = {
  authenticate,
  optionalAuth,
  authorize,
  resourceOwner,
  authRateLimit,
};
