const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

/**
 * User Schema
 * Defines the structure of user documents in MongoDB
 */
const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [50, 'Name cannot exceed 50 characters'],
    minlength: [2, 'Name must be at least 2 characters long'],
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    trim: true,
    lowercase: true,
    match: [
      /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
      'Please enter a valid email address'
    ],
    maxlength: [100, 'Email cannot exceed 100 characters'],
  },
  password: {
    type: String,
    required: function() {
      // Password is required unless user signed up with Google
      return !this.googleId;
    },
    minlength: [6, 'Password must be at least 6 characters long'],
    maxlength: [128, 'Password cannot exceed 128 characters'],
    select: false, // Don't include password in queries by default
    validate: {
      validator: function(password) {
        // Only validate password if it exists (for Google users)
        if (!password) return true;
        // Password must contain at least one lowercase, one uppercase, and one number
        return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password);
      },
      message: 'Password must contain at least one lowercase letter, one uppercase letter, and one number'
    }
  },
  googleId: {
    type: String,
    unique: true,
    sparse: true, // Allows multiple null values for users who didn't sign up with Google
    trim: true,
  },
  avatar: {
    type: String,
    default: null,
    validate: {
      validator: function(avatar) {
        if (!avatar) return true;
        // Basic URL validation for avatar
        return /^https?:\/\/.+/.test(avatar);
      },
      message: 'Avatar must be a valid URL'
    }
  },
  phone: {
    type: String,
    default: null,
    trim: true,
    validate: {
      validator: function(phone) {
        if (!phone) return true;
        // Basic phone number validation (10-15 digits)
        return /^\d{10,15}$/.test(phone);
      },
      message: 'Phone number must be between 10 and 15 digits'
    }
  },
  role: {
    type: String,
    enum: ['user', 'admin', 'superadmin'],
    default: 'user',
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  isEmailVerified: {
    type: Boolean,
    default: false,
  },
  emailVerificationToken: {
    type: String,
    select: false,
  },
  emailVerificationExpires: {
    type: Date,
    select: false,
  },
  passwordResetToken: {
    type: String,
    select: false,
  },
  passwordResetExpires: {
    type: Date,
    select: false,
  },
  passwordChangedAt: {
    type: Date,
    select: false,
  },
  lastLogin: {
    type: Date,
    default: null,
  },
  loginAttempts: {
    type: Number,
    default: 0,
  },
  lockUntil: {
    type: Date,
    select: false,
  },
  preferences: {
    language: {
      type: String,
      enum: ['en', 'hi', 'es', 'fr'],
      default: 'en',
    },
    currency: {
      type: String,
      enum: ['INR', 'USD', 'EUR', 'GBP'],
      default: 'INR',
    },
    notifications: {
      email: { type: Boolean, default: true },
      sms: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
      marketing: { type: Boolean, default: false },
    },
    privacy: {
      shareData: { type: Boolean, default: false },
      showProfile: { type: Boolean, default: true },
    },
  },
  metadata: {
    source: {
      type: String,
      enum: ['email', 'google', 'apple', 'facebook'],
      default: 'email',
    },
    userAgent: String,
    ipAddress: String,
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], default: [0, 0] }, // Default coordinates [longitude, latitude]
    },
  },
}, {
  timestamps: true, // Automatically adds createdAt and updatedAt
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

/**
 * Virtual Fields
 */
userSchema.virtual('isLocked').get(function() {
  return !!(this.lockUntil && this.lockUntil > Date.now());
});

userSchema.virtual('fullName').get(function() {
  return this.name;
});

/**
 * Indexes for better query performance
 */
userSchema.index({ email: 1 });
userSchema.index({ googleId: 1 });
userSchema.index({ phone: 1 });
userSchema.index({ role: 1 });
userSchema.index({ isActive: 1 });
userSchema.index({ createdAt: -1 });
userSchema.index({ 'metadata.location': '2dsphere' });

/**
 * Pre-save middleware to hash password
 */
userSchema.pre('save', async function(next) {
  // Only hash the password if it has been modified (or is new)
  if (!this.isModified('password')) {
    return next();
  }

  try {
    // Hash password with cost factor from environment or default 12
    const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12;
    const salt = await bcrypt.genSalt(saltRounds);
    this.password = await bcrypt.hash(this.password, salt);
    
    // Update passwordChangedAt when password is changed
    this.passwordChangedAt = new Date();
    
    next();
  } catch (error) {
    next(error);
  }
});

/**
 * Pre-save middleware to handle email case
 */
userSchema.pre('save', function(next) {
  // Ensure email is always lowercase
  if (this.email) {
    this.email = this.email.toLowerCase();
  }
  next();
});

/**
 * Instance method to compare password for login
 */
userSchema.methods.comparePassword = async function(candidatePassword) {
  try {
    if (!this.password) {
      throw new Error('No password set for this user');
    }
    return await bcrypt.compare(candidatePassword, this.password);
  } catch (error) {
    throw new Error('Password comparison failed');
  }
};

/**
 * Instance method to get user data without sensitive information
 */
userSchema.methods.getPublicProfile = function() {
  const userObject = this.toObject();
  
  // Remove sensitive fields
  delete userObject.password;
  delete userObject.__v;
  delete userObject.emailVerificationToken;
  delete userObject.emailVerificationExpires;
  delete userObject.passwordResetToken;
  delete userObject.passwordResetExpires;
  delete userObject.passwordChangedAt;
  delete userObject.loginAttempts;
  delete userObject.lockUntil;
  
  return userObject;
};

/**
 * Instance method to check if account is locked
 */
userSchema.methods.isAccountLocked = function() {
  return !!(this.lockUntil && this.lockUntil > Date.now());
};

/**
 * Instance method to increment login attempts
 */
userSchema.methods.incLoginAttempts = async function() {
  // If we have a previous lock that has expired, restart at 1
  if (this.lockUntil && this.lockUntil < Date.now()) {
    return this.updateOne({
      $unset: { lockUntil: 1 },
      $set: { loginAttempts: 1 }
    });
  }
  
  const updates = { $inc: { loginAttempts: 1 } };
  
  // Lock account after 5 failed attempts for 2 hours
  if (this.loginAttempts + 1 >= 5 && !this.isLocked) {
    updates.$set = { lockUntil: Date.now() + 2 * 60 * 60 * 1000 }; // 2 hours
  }
  
  return this.updateOne(updates);
};

/**
 * Instance method to reset login attempts
 */
userSchema.methods.resetLoginAttempts = async function() {
  return this.updateOne({
    $unset: { loginAttempts: 1, lockUntil: 1 }
  });
};

/**
 * Static method to find user by email or Google ID
 */
userSchema.statics.findByEmailOrGoogle = function(email, googleId = null) {
  if (googleId) {
    return this.findOne({ 
      $or: [{ email }, { googleId }],
      isActive: true 
    });
  }
  return this.findOne({ 
    email, 
    isActive: true 
  });
};

/**
 * Static method to create email verification token
 */
userSchema.statics.createEmailVerificationToken = function() {
  const crypto = require('crypto');
  const verificationToken = crypto.randomBytes(32).toString('hex');
  
  return {
    token: verificationToken,
    expires: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
  };
};

/**
 * Static method to create password reset token
 */
userSchema.statics.createPasswordResetToken = function() {
  const crypto = require('crypto');
  const resetToken = crypto.randomBytes(32).toString('hex');
  
  return {
    token: resetToken,
    expires: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
  };
};

const User = mongoose.model('User', userSchema);

module.exports = User;
