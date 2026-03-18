const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const {
  getOverview,
  getBookings,
  getAddresses,
  getNotifications,
  markNotificationRead,
  getSettings,
} = require('../controllers/dashboardController');

/**
 * Dashboard Routes
 * All routes for dashboard functionality (protected)
 */

/**
 * @route   GET /api/dashboard/overview
 * @desc    Get dashboard overview with stats and recent activity
 * @access  Private
 */
router.get('/overview', authenticate, getOverview);

/**
 * @route   GET /api/dashboard/bookings
 * @desc    Get user's bookings with pagination and filtering
 * @access  Private
 */
router.get('/bookings', authenticate, getBookings);

/**
 * @route   GET /api/dashboard/addresses
 * @desc    Get user's saved addresses
 * @access  Private
 */
router.get('/addresses', authenticate, getAddresses);

/**
 * @route   GET /api/dashboard/notifications
 * @desc    Get user's notifications with pagination
 * @access  Private
 */
router.get('/notifications', authenticate, getNotifications);

/**
 * @route   PATCH /api/dashboard/notifications/:id/read
 * @desc    Mark notification as read
 * @access  Private
 */
router.patch('/notifications/:id/read', authenticate, markNotificationRead);

/**
 * @route   GET /api/dashboard/settings
 * @desc    Get user's account settings
 * @access  Private
 */
router.get('/settings', authenticate, getSettings);

module.exports = router;
