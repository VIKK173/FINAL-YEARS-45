# ServiceHub - Production-Ready Full Stack Home Services Platform

A comprehensive, production-ready full-stack application for home services booking with enterprise-grade security, authentication, and best practices. Built using Node.js, Express, MongoDB, and JWT.

## 🚀 Enhanced Features

### 🔐 Security & Authentication
- **JWT Authentication** with refresh tokens and secure cookie handling
- **Google OAuth Integration** with proper token verification
- **Advanced Security**: Helmet.js, CORS, rate limiting, XSS protection
- **Input Validation**: Comprehensive validation using express-validator
- **Password Security**: bcrypt with configurable salt rounds
- **Account Locking**: Automatic account locking after failed attempts
- **Security Headers**: Content Security Policy, HSTS, XSS protection

### 📁 Enterprise Architecture
- **MVC Pattern**: Controllers, Models, Views separation
- **Middleware Layer**: Authentication, authorization, security middleware
- **Error Handling**: Custom error classes with structured responses
- **Logging System**: Comprehensive logging with multiple levels
- **Environment Management**: Secure environment variable handling
- **Validation Layer**: Request validation and sanitization

### 🛡️ Security Features
- **Rate Limiting**: Multiple rate limiters for different endpoints
- **Input Sanitization**: MongoDB injection prevention, XSS protection
- **Security Monitoring**: Suspicious activity detection and logging
- **CORS Protection**: Dynamic origin validation
- **Request Size Limits**: Protection against large payload attacks
- **IP Filtering**: Whitelist/blacklist support

## 📁 Project Structure

```
ServiceHub/
├── backend/                           # Backend application
│   ├── config/
│   │   └── db.js                     # Database configuration with error handling
│   ├── controllers/
│   │   ├── authController.js         # Authentication business logic
│   │   └── dashboardController.js    # Dashboard functionality
│   ├── middleware/
│   │   ├── auth.js                   # JWT authentication & authorization
│   │   └── security.js               # Security middleware (rate limiting, etc.)
│   ├── models/
│   │   └── User.js                   # Enhanced User model with security features
│   ├── routes/
│   │   ├── auth.js                   # Authentication routes
│   │   └── dashboard.js              # Protected dashboard routes
│   ├── utils/
│   │   ├── errorHandler.js           # Custom error classes and handlers
│   │   └── logger.js                 # Structured logging system
│   ├── validators/
│   │   └── authValidator.js          # Input validation rules
│   ├── logs/                         # Application logs
│   ├── uploads/                      # File upload directory
│   ├── scripts/                      # Database scripts
│   ├── .env.example                  # Environment variables template
│   ├── .env                          # Actual environment variables (gitignored)
│   ├── package.json                  # Dependencies and scripts
│   └── server.js                     # Enhanced main server file
├── frontend-auth.js                  # Frontend authentication helpers
├── Index.html                        # Main frontend application
└── README.md                         # This file
```

## 🛠️ Enhanced Technology Stack

### Backend
- **Node.js** - Runtime environment (v14+)
- **Express.js** - Web framework with security middleware
- **MongoDB** - NoSQL database with Mongoose ODM
- **JWT** - JSON Web Tokens with refresh token support
- **bcryptjs** - Secure password hashing
- **Helmet.js** - Security headers and protections
- **express-rate-limit** - Advanced rate limiting
- **express-validator** - Input validation and sanitization
- **Morgan** - HTTP request logging
- **Compression** - Response compression
- **CORS** - Cross-origin resource sharing
- **Google Auth Library** - OAuth 2.0 integration

### Security & Monitoring
- **express-mongo-sanitize** - NoSQL injection prevention
- **XSS** - Cross-site scripting protection
- **Custom Error Handling** - Structured error responses
- **Structured Logging** - Multi-level logging system
- **Security Monitoring** - Suspicious activity detection

## 📋 Enhanced Prerequisites

Before running this application, make sure you have:

1. **Node.js** (v14 or higher) - [Download Node.js](https://nodejs.org/)
2. **MongoDB** - [Download MongoDB](https://www.mongodb.com/try/download/community)
3. **Git** - [Download Git](https://git-scm.com/)

## 🚀 Enhanced Setup Instructions

### 1. Clone the Repository
```bash
git clone <repository-url>
cd FINAL-YEARS-PROJECT-main
```

### 2. Backend Setup

#### Navigate to backend directory:
```bash
cd backend
```

#### Install dependencies:
```bash
npm install
```

#### Configure Environment Variables:
Copy the example environment file and update it:

```bash
cp .env.example .env
```

Edit the `.env` file and update the following **CRITICAL** settings:

```env
# Server Configuration
NODE_ENV=development
PORT=5000
API_VERSION=v1

# Database Configuration
MONGODB_URI=mongodb://localhost:27017/servicehub
MONGODB_TEST_URI=mongodb://localhost:27017/servicehub_test

# JWT Configuration (CHANGE THESE IN PRODUCTION!)
JWT_SECRET=your_super_secret_jwt_key_minimum_32_characters_long_change_this_in_production
JWT_EXPIRE=7d
JWT_REFRESH_SECRET=your_refresh_token_secret_key_minimum_32_characters
JWT_REFRESH_EXPIRE=30d

# Google OAuth Configuration
GOOGLE_CLIENT_ID=your_google_client_id_from_google_cloud_console
GOOGLE_CLIENT_SECRET=your_google_client_secret_from_google_cloud_console

# Security Configuration
BCRYPT_SALT_ROUNDS=12
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
SESSION_SECRET=your_session_secret_key_minimum_32_characters

# CORS Configuration
ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:5500,http://localhost:5500
```

**🔒 Security Notes:**
- **NEVER** commit `.env` file to version control
- **ALWAYS** use strong, random secrets in production
- **CHANGE** all default secrets before deploying
- **ENABLE** HTTPS in production

### 3. Database Setup

#### Start MongoDB:
```bash
# On Windows
net start MongoDB

# On macOS (using Homebrew)
brew services start mongodb-community

# On Linux
sudo systemctl start mongod
```

#### Create Database:
MongoDB will automatically create the `servicehub` database when you first run the application.

### 4. Run the Application

#### Start Backend Server:
```bash
# In the backend directory
npm start

# For development with auto-reload
npm run dev

# Run tests
npm test

# Lint code
npm run lint
```

The backend will start on `http://localhost:5000`

#### Start Frontend:
Open `Index.html` in your web browser or use a live server:

```bash
# Using Python (if installed)
python -m http.server 3000

# Using Node.js (if you have http-server)
npx http-server -p 3000

# Or simply open Index.html in your browser
```

The frontend will be available at `http://localhost:3000` or similar

## 📡 Enhanced API Endpoints

### Authentication Routes

| Method | Endpoint | Description | Rate Limit |
|--------|----------|-------------|------------|
| POST | `/api/auth/signup` | Register new user | 5/hour |
| POST | `/api/auth/login` | Login with email/password | 5/hour |
| POST | `/api/auth/google-login` | Login with Google OAuth | 5/hour |
| GET | `/api/auth/me` | Get current user profile | 100/hour |
| POST | `/api/auth/logout` | Logout user | 100/hour |
| POST | `/api/auth/refresh` | Refresh access token | 100/hour |

### Dashboard Routes (Protected)

| Method | Endpoint | Description | Authentication |
|--------|----------|-------------|---------------|
| GET | `/api/dashboard/overview` | Get dashboard overview | Required |
| GET | `/api/dashboard/bookings` | Get user bookings | Required |
| GET | `/api/dashboard/addresses` | Get user addresses | Required |
| GET | `/api/dashboard/notifications` | Get user notifications | Required |
| PATCH | `/api/dashboard/notifications/:id/read` | Mark notification as read | Required |
| GET | `/api/dashboard/settings` | Get user settings | Required |

### System Routes

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check with system info |
| GET | `/api` | API documentation |

## 🔐 Enhanced Security Features

### Authentication & Authorization
- **JWT Tokens**: Access tokens (15 min) + Refresh tokens (30 days)
- **Secure Cookies**: HttpOnly, Secure, SameSite cookies
- **Account Locking**: Automatic lock after 5 failed attempts (2 hours)
- **Password Policy**: Minimum 6 chars, uppercase, lowercase, number
- **Token Blacklisting**: Automatic token invalidation on password change

### Security Middleware
- **Helmet.js**: Security headers (CSP, HSTS, XSS Protection)
- **Rate Limiting**: Multiple limiters for different endpoint types
- **Input Validation**: Comprehensive validation and sanitization
- **XSS Protection**: Cross-site scripting prevention
- **MongoDB Sanitization**: NoSQL injection prevention
- **CORS Protection**: Dynamic origin validation
- **Request Size Limits**: Protection against large payloads

### Monitoring & Logging
- **Structured Logging**: Multi-level logging (error, warn, info, debug)
- **Security Events**: Automatic logging of security incidents
- **Request Logging**: HTTP request/response logging with timing
- **Error Tracking**: Comprehensive error reporting and tracking

## 📊 Enhanced Error Handling

### Custom Error Classes
- **ValidationError**: Input validation failures (400)
- **AuthenticationError**: Auth-related failures (401)
- **AuthorizationError**: Permission failures (403)
- **NotFoundError**: Resource not found (404)
- **ConflictError**: Resource conflicts (409)
- **RateLimitError**: Rate limiting (429)
- **DatabaseError**: Database failures (500)
- **ExternalServiceError**: Third-party service failures (502)

### Error Response Format
```json
{
  "success": false,
  "message": "Error description",
  "errors": [
    {
      "field": "email",
      "message": "Invalid email format",
      "value": "invalid-email"
    }
  ]
}
```

## 🔒 Production Security Checklist

### Environment Security
- [ ] Change all default secrets and keys
- [ ] Use strong, random JWT secrets (32+ chars)
- [ ] Set NODE_ENV=production
- [ ] Configure proper CORS origins
- [ ] Enable HTTPS with valid SSL certificate

### Database Security
- [ ] Use MongoDB authentication
- [ ] Enable MongoDB encryption
- [ ] Set up database backups
- [ ] Configure connection limits
- [ ] Use connection string with credentials

### Application Security
- [ ] Enable all security headers
- [ ] Configure proper rate limits
- [ ] Set up monitoring and alerting
- [ ] Implement log rotation
- [ ] Configure firewall rules

### Monitoring & Maintenance
- [ ] Set up application monitoring
- [ ] Configure error tracking (Sentry, etc.)
- [ ] Set up database monitoring
- [ ] Implement backup strategy
- [ ] Configure automated security updates

## 🧪 Testing

### Run Tests
```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run with coverage
npm run test:coverage
```

### Test Coverage
- Authentication endpoints
- Input validation
- Error handling
- Security middleware
- Database operations

## 📝 Enhanced Development Notes

### Code Quality
- **ESLint**: AirBnb style guide
- **Prettier**: Code formatting
- **Git Hooks**: Pre-commit validation
- **TypeScript**: Optional type checking

### Performance
- **Compression**: Gzip response compression
- **Caching**: Response caching headers
- **Database Indexing**: Optimized queries
- **Connection Pooling**: Efficient database connections

### Scalability
- **Modular Architecture**: Separated concerns
- **Async/Await**: Non-blocking operations
- **Error Boundaries**: Graceful error handling
- **Health Checks**: System monitoring

## 🤝 Enhanced Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Follow the code style guidelines
4. Write tests for new features
5. Ensure all tests pass (`npm test`)
6. Commit your changes (`git commit -m 'Add amazing feature'`)
7. Push to the branch (`git push origin feature/amazing-feature`)
8. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Enhanced Support & Troubleshooting

### Common Issues

#### 1. MongoDB Connection Error
```
Error: connect ECONNREFUSED 127.0.0.1:27017
```
**Solutions:**
- Ensure MongoDB is running
- Check MongoDB service status
- Verify connection string in `.env`
- Check firewall settings

#### 2. JWT Secret Error
```
JsonWebTokenError: secret or public key must be provided
```
**Solutions:**
- Set `JWT_SECRET` in `.env` file
- Ensure secret is at least 32 characters
- Restart server after changing `.env`

#### 3. Rate Limit Error
```
Too many requests from this IP
```
**Solutions:**
- Wait for rate limit window to reset
- Check `RATE_LIMIT_MAX_REQUESTS` in `.env`
- Verify no infinite loops in client code

#### 4. CORS Error
```
Access to fetch blocked by CORS policy
```
**Solutions:**
- Add your frontend URL to `ALLOWED_ORIGINS`
- Check for trailing slashes in URLs
- Verify preflight requests are handled

### Debug Mode

Enable detailed logging:
```env
NODE_ENV=development
LOG_LEVEL=debug
```

### Health Check

Monitor application health:
```bash
curl http://localhost:5000/health
```

## 🎯 Enhanced Roadmap

### Upcoming Features
- [ ] Email verification system
- [ ] Password reset functionality
- [ ] Two-factor authentication (2FA)
- [ ] Role-based access control (RBAC)
- [ ] File upload with validation
- [ ] Real-time notifications (WebSocket)
- [ ] API rate limiting per user
- [ ] Advanced analytics dashboard
- [ ] Mobile API optimization
- [ ] Microservices architecture

### Performance Improvements
- [ ] Redis caching layer
- [ ] Database query optimization
- [ ] CDN integration
- [ ] Load balancing
- [ ] Database sharding
- [ ] API response caching

### Security Enhancements
- [ ] Web Application Firewall (WAF)
- [ ] DDoS protection
- [ ] Advanced threat detection
- [ ] Security audit logging
- [ ] Penetration testing
- [ ] Compliance certifications (SOC2, GDPR)

---

## 🏆 Production Deployment

This application is production-ready with enterprise-grade security, monitoring, and scalability features. Follow the security checklist and deployment guide for a secure, scalable deployment.
