const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss');
const logger = require('../utils/logger');

/**
 * Security Middleware Configuration
 * Provides comprehensive security measures for the application
 */

/**
 * Rate Limiting Configuration
 */
const createRateLimiter = (options = {}) => {
  const defaultOptions = {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100, // limit each IP to 100 requests per windowMs
    message: {
      success: false,
      message: 'Too many requests from this IP, please try again later.',
    },
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
    handler: (req, res) => {
      logger.security('Rate limit exceeded', {
        ip: req.ip,
        url: req.originalUrl,
        userAgent: req.get('User-Agent'),
      });
      res.status(429).json({
        success: false,
        message: 'Too many requests from this IP, please try again later.',
      });
    },
  };

  return rateLimit({ ...defaultOptions, ...options });
};

/**
 * General Rate Limiter
 */
const generalLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
});

/**
 * Auth Rate Limiter (Stricter for auth routes)
 */
const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50, // limit each IP to 50 auth requests per windowMs (increased for development)
  message: {
    success: false,
    message: 'Too many authentication attempts, please try again later.',
  },
});

/**
 * Password Reset Rate Limiter
 */
const passwordResetLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3, // limit each IP to 3 password reset requests per hour
  message: {
    success: false,
    message: 'Too many password reset attempts, please try again later.',
  },
});

/**
 * API Rate Limiter (For general API endpoints)
 */
const apiLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200, // limit each IP to 200 requests per windowMs
});

/**
 * Helmet Configuration
 * Sets various HTTP headers to help protect the app
 */
const helmetConfig = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:"],
      scriptSrc: ["'self'"],
      connectSrc: ["'self'", "https://accounts.google.com"],
    },
  },
  crossOriginEmbedderPolicy: false, // Disable for compatibility with some browsers
  hsts: {
    maxAge: 31536000, // 1 year
    includeSubDomains: true,
    preload: true,
  },
});

/**
 * MongoDB Sanitization Middleware
 * Prevents NoSQL Injection attacks
 */
const mongoSanitizeConfig = mongoSanitize({
  replaceWith: '_', // Replace prohibited characters with underscore
});

/**
 * XSS Protection Middleware
 * Prevents Cross-Site Scripting attacks
 */
const xssProtection = (req, res, next) => {
  if (req.body) {
    Object.keys(req.body).forEach(key => {
      if (typeof req.body[key] === 'string') {
        req.body[key] = xss(req.body[key]);
      }
    });
  }
  
  if (req.query) {
    Object.keys(req.query).forEach(key => {
      if (typeof req.query[key] === 'string') {
        req.query[key] = xss(req.query[key]);
      }
    });
  }
  
  next();
};

/**
 * Request Size Limiter
 * Prevents large payload attacks
 */
const requestSizeLimit = (req, res, next) => {
  const contentLength = req.get('content-length');
  const maxSize = parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024; // 10MB default
  
  if (contentLength && parseInt(contentLength) > maxSize) {
    logger.security('Request size limit exceeded', {
      ip: req.ip,
      url: req.originalUrl,
      contentLength,
      maxSize,
    });
    
    return res.status(413).json({
      success: false,
      message: 'Request entity too large',
    });
  }
  
  next();
};

/**
 * Security Headers Middleware
 * Adds additional security headers
 */
const securityHeaders = (req, res, next) => {
  // Prevent MIME type sniffing
  res.setHeader('X-Content-Type-Options', 'nosniff');
  
  // Enable XSS protection
  res.setHeader('X-XSS-Protection', '1; mode=block');
  
  // Prevent clickjacking
  res.setHeader('X-Frame-Options', 'DENY');
  
  // Referrer policy
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  // Permissions policy
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  
  next();
};

/**
 * IP Whitelist/Blacklist Middleware
 */
const ipFilter = (req, res, next) => {
  const clientIp = req.ip || req.connection.remoteAddress;
  
  // Add your blacklist logic here
  const blacklistedIPs = process.env.BLACKLISTED_IPS ? 
    process.env.BLACKLISTED_IPS.split(',') : [];
  
  if (blacklistedIPs.includes(clientIp)) {
    logger.security('Blacklisted IP attempted access', {
      ip: clientIp,
      url: req.originalUrl,
      userAgent: req.get('User-Agent'),
    });
    
    return res.status(403).json({
      success: false,
      message: 'Access denied',
    });
  }
  
  // Add your whitelist logic here
  const whitelistedIPs = process.env.WHITELISTED_IPS ? 
    process.env.WHITELISTED_IPS.split(',') : [];
  
  if (whitelistedIPs.length > 0 && !whitelistedIPs.includes(clientIp)) {
    logger.security('Non-whitelisted IP attempted access', {
      ip: clientIp,
      url: req.originalUrl,
      userAgent: req.get('User-Agent'),
    });
    
    return res.status(403).json({
      success: false,
      message: 'Access denied',
    });
  }
  
  next();
};

/**
 * Suspicious Activity Detection
 */
const suspiciousActivityDetection = (req, res, next) => {
  const suspiciousPatterns = [
    /\.\./,  // Directory traversal
    /<script/i,  // XSS attempt
    /union.*select/i,  // SQL injection attempt
    /\$where/i,  // NoSQL injection attempt
  ];
  
  const url = req.originalUrl;
  const userAgent = req.get('User-Agent') || '';
  
  for (const pattern of suspiciousPatterns) {
    if (pattern.test(url) || pattern.test(userAgent)) {
      logger.security('Suspicious activity detected', {
        ip: req.ip,
        url: req.originalUrl,
        userAgent,
        pattern: pattern.source,
      });
      
      return res.status(400).json({
        success: false,
        message: 'Invalid request',
      });
    }
  }
  
  next();
};

module.exports = {
  generalLimiter,
  authLimiter,
  passwordResetLimiter,
  apiLimiter,
  helmetConfig,
  mongoSanitizeConfig,
  xssProtection,
  requestSizeLimit,
  securityHeaders,
  ipFilter,
  suspiciousActivityDetection,
  createRateLimiter,
};
