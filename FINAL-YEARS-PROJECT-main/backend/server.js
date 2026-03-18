require('dotenv').config(); // Load environment variables
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const compression = require('compression');
const connectDB = require('./config/db');
const { globalErrorHandler } = require('./utils/errorHandler');
const logger = require('./utils/logger');
const {
  generalLimiter,
  authLimiter,
  helmetConfig,
  mongoSanitizeConfig,
  xssProtection,
  requestSizeLimit,
  securityHeaders,
  suspiciousActivityDetection,
} = require('./middleware/security');

/**
 * Initialize Express App
 */
const app = express();

/**
 * Connect to Database
 */
connectDB();

/**
 * Trust Proxy (for getting real IP behind load balancers)
 */
app.set('trust proxy', 1);

/**
 * Security Middleware
 */
app.use(helmetConfig);
app.use(securityHeaders);
app.use(suspiciousActivityDetection);

/**
 * CORS Configuration
 */
const allowedOrigins = process.env.ALLOWED_ORIGINS 
  ? process.env.ALLOWED_ORIGINS.split(',') 
  : ['http://localhost:3000', 'http://127.0.0.1:5500', 'http://localhost:5500'];

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      logger.security('CORS violation', { origin, url: 'unknown' });
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  exposedHeaders: ['X-Total-Count', 'X-Page-Count'],
}));

/**
 * Rate Limiting
 */
app.use(generalLimiter);

/**
 * Request Logging Middleware
 */
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined', {
    stream: {
      write: (message) => {
        logger.info(message.trim());
      }
    }
  }));
}

/**
 * Custom Request Logging with Response Time
 */
app.use((req, res, next) => {
  const startTime = Date.now();
  
  res.on('finish', () => {
    const responseTime = Date.now() - startTime;
    logger.http(req, res, responseTime);
  });
  
  next();
});

/**
 * Body Parsing Middleware
 */
app.use(express.json({ 
  limit: '10mb',
  verify: (req, res, buf) => {
    req.rawBody = buf;
  }
}));
app.use(express.urlencoded({ 
  extended: true, 
  limit: '10mb' 
}));

/**
 * Security Middleware
 */
app.use(mongoSanitizeConfig);
app.use(xssProtection);
app.use(requestSizeLimit);

/**
 * Compression Middleware
 */
app.use(compression());

/**
 * Health Check Endpoint
 */
app.get('/health', (req, res) => {
  const healthCheck = {
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    version: process.env.npm_package_version || '1.0.0',
    memory: process.memoryUsage(),
    database: 'Connected', // This would be dynamic in a real app
  };

  res.status(200).json({
    success: true,
    message: 'ServiceHub Backend is healthy',
    data: healthCheck,
  });
});

/**
 * API Routes
 */

// Authentication routes (with stricter rate limiting)
app.use('/api/auth', authLimiter, require('./routes/auth'));

// Dashboard routes (protected)
app.use('/api/dashboard', require('./routes/dashboard'));

// API documentation route
app.get('/api', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'ServiceHub API',
    version: 'v1',
    endpoints: {
      auth: {
        'POST /api/auth/signup': 'Register new user',
        'POST /api/auth/login': 'Login user',
        'POST /api/auth/google-login': 'Google OAuth login',
        'GET /api/auth/me': 'Get current user profile',
        'POST /api/auth/logout': 'Logout user',
        'POST /api/auth/refresh': 'Refresh access token',
      },
      dashboard: {
        'GET /api/dashboard/overview': 'Get dashboard overview',
        'GET /api/dashboard/bookings': 'Get user bookings',
        'GET /api/dashboard/addresses': 'Get user addresses',
        'GET /api/dashboard/notifications': 'Get user notifications',
        'GET /api/dashboard/settings': 'Get user settings',
      },
    },
    documentation: 'https://api.servicehub.com/docs',
  });
});

/**
 * 404 Handler - Route not found
 */
app.use('*', (req, res) => {
  logger.security('404 - Route not found', {
    ip: req.ip,
    url: req.originalUrl,
    method: req.method,
    userAgent: req.get('User-Agent'),
  });

  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
    availableEndpoints: [
      'GET /health',
      'GET /api',
      'POST /api/auth/signup',
      'POST /api/auth/login',
      'POST /api/auth/google-login',
      'GET /api/auth/me',
      'POST /api/auth/logout',
      'POST /api/auth/refresh',
      'GET /api/dashboard/overview',
      'GET /api/dashboard/bookings',
      'GET /api/dashboard/addresses',
      'GET /api/dashboard/notifications',
      'GET /api/dashboard/settings',
    ],
  });
});

/**
 * Global Error Handler
 */
app.use(globalErrorHandler);

/**
 * Graceful Shutdown Handlers
 */
const gracefulShutdown = (signal) => {
  logger.info(`Received ${signal}. Starting graceful shutdown...`);
  
  server.close(() => {
    logger.info('HTTP server closed.');
    
    // Close database connections
    // This would be implemented based on your database setup
    
    logger.info('Graceful shutdown completed.');
    process.exit(0);
  });

  // Force close after 30 seconds
  setTimeout(() => {
    logger.error('Could not close connections in time, forcefully shutting down');
    process.exit(1);
  }, 30000);
};

/**
 * Start Server
 */
const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  logger.info(`🚀 ServiceHub Backend started successfully`);
  logger.info(`📍 Server running on port ${PORT}`);
  logger.info(`� Health check: http://localhost:${PORT}/health`);
  logger.info(`� API documentation: http://localhost:${PORT}/api`);
  logger.info(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
});

/**
 * Handle Uncaught Exceptions
 */
process.on('uncaughtException', (err) => {
  logger.error('UNCAUGHT EXCEPTION! 💥 Shutting down...', {
    error: err.message,
    stack: err.stack,
  });
  process.exit(1);
});

/**
 * Handle Unhandled Promise Rejections
 */
process.on('unhandledRejection', (err) => {
  logger.error('UNHANDLED REJECTION! 💥 Shutting down...', {
    error: err.message,
    stack: err.stack,
  });
  
  server.close(() => {
    process.exit(1);
  });
});

/**
 * Handle SIGTERM
 */
process.on('SIGTERM', () => {
  gracefulShutdown('SIGTERM');
});

/**
 * Handle SIGINT
 */
process.on('SIGINT', () => {
  gracefulShutdown('SIGINT');
});

module.exports = app;
