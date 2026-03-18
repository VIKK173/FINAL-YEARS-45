const { catchAsync, NotFoundError, AuthorizationError } = require('../utils/errorHandler');
const logger = require('../utils/logger');

/**
 * Dashboard Controller
 * Handles dashboard-related business logic
 */

/**
 * Get Dashboard Overview
 * GET /api/dashboard/overview
 */
const getOverview = catchAsync(async (req, res, next) => {
  const user = req.user;

  logger.database('find', 'dashboard', { 
    userId: user._id, 
    operation: 'getOverview' 
  });

  // Mock dashboard data - in real app, this would come from database
  const overviewData = {
    user: {
      name: user.name,
      email: user.email,
      phone: user.phone,
      avatar: user.avatar,
      memberSince: user.createdAt,
      lastLogin: user.lastLogin,
    },
    stats: {
      totalBookings: 12,
      completedBookings: 8,
      pendingBookings: 2,
      cancelledBookings: 2,
      totalSpent: 15420,
      savedAddresses: 3,
    },
    recentActivity: [
      {
        id: '#SH1005',
        service: 'Deep Home Cleaning',
        date: '2024-03-18',
        status: 'completed',
        amount: 2099,
      },
      {
        id: '#SH1004',
        service: 'AC Service & Repair',
        date: '2024-03-15',
        status: 'pending',
        amount: 419,
      },
      {
        id: '#SH1003',
        service: 'Plumbing Repair',
        date: '2024-03-10',
        status: 'completed',
        amount: 899,
      },
    ],
    upcomingBookings: [
      {
        id: '#SH1006',
        service: 'Kitchen Cleaning',
        date: '2024-03-20',
        time: '10:00 AM',
        professional: 'Rani Sharma',
        amount: 1299,
      },
      {
        id: '#SH1004',
        service: 'AC Service & Repair',
        date: '2024-03-22',
        time: '2:00 PM',
        professional: 'Amit Kumar',
        amount: 419,
      },
    ],
  };

  res.status(200).json({
    success: true,
    message: 'Dashboard overview retrieved successfully',
    data: overviewData,
  });
});

/**
 * Get User Bookings
 * GET /api/dashboard/bookings
 */
const getBookings = catchAsync(async (req, res, next) => {
  const user = req.user;
  const { status, page = 1, limit = 10 } = req.query;

  logger.database('find', 'bookings', { 
    userId: user._id, 
    status, 
    page, 
    limit 
  });

  // Mock bookings data - in real app, this would come from database
  const allBookings = [
    {
      id: '#SH1001',
      service: 'Deep Home Cleaning',
      subService: 'Deep Clean 2BHK',
      date: '2024-03-05',
      time: '10:00 AM',
      professional: 'Sunita Devi',
      amount: 2099,
      status: 'completed',
      rating: 5,
      address: 'B-204, Sunshine Apartments, MG Road, Koramangala',
      paymentMethod: 'UPI',
      images: ['https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=300&q=80'],
    },
    {
      id: '#SH1002',
      service: 'AC Service & Repair',
      subService: 'AC Service & Check-up',
      date: '2024-03-08',
      time: '2:00 PM',
      professional: 'Amit Sharma',
      amount: 419,
      status: 'completed',
      rating: 4,
      address: 'A-101, Green Valley, Electronic City',
      paymentMethod: 'Cash',
      images: ['https://images.unsplash.com/photo-1621905252507-b35492cc74b4?w=300&q=80'],
    },
    {
      id: '#SH1003',
      service: 'Plumbing Repair',
      subService: 'Pipe Leakage Fix',
      date: '2024-03-10',
      time: '11:00 AM',
      professional: 'Ramesh Kumar',
      amount: 899,
      status: 'completed',
      rating: 5,
      address: 'C-502, Tech Park, Whitefield',
      paymentMethod: 'Card',
      images: ['https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=300&q=80'],
    },
    {
      id: '#SH1004',
      service: 'AC Service & Repair',
      subService: 'AC Service & Check-up',
      date: '2024-03-22',
      time: '2:00 PM',
      professional: 'Amit Kumar',
      amount: 419,
      status: 'pending',
      address: 'A-101, Green Valley, Electronic City',
      paymentMethod: 'UPI',
      images: ['https://images.unsplash.com/photo-1621905252507-b35492cc74b4?w=300&q=80'],
    },
    {
      id: '#SH1005',
      service: 'Deep Home Cleaning',
      subService: 'Deep Clean 2BHK',
      date: '2024-03-18',
      time: '10:00 AM',
      professional: 'Sunita Devi',
      amount: 2099,
      status: 'completed',
      rating: 5,
      address: 'B-204, Sunshine Apartments, MG Road, Koramangala',
      paymentMethod: 'UPI',
      images: ['https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=300&q=80'],
    },
    {
      id: '#SH1006',
      service: 'Kitchen Cleaning',
      subService: 'Kitchen Deep Clean',
      date: '2024-03-20',
      time: '10:00 AM',
      professional: 'Rani Sharma',
      amount: 1299,
      status: 'confirmed',
      address: 'D-303, Lake View Apartments, Indiranagar',
      paymentMethod: 'Wallet',
      images: ['https://images.unsplash.com/photo-1560066984-138daaa4e5b4?w=300&q=80'],
    },
  ];

  // Filter by status if provided
  let filteredBookings = allBookings;
  if (status && status !== 'all') {
    filteredBookings = allBookings.filter(booking => booking.status === status);
  }

  // Pagination
  const startIndex = (page - 1) * limit;
  const endIndex = startIndex + parseInt(limit);
  const paginatedBookings = filteredBookings.slice(startIndex, endIndex);

  res.status(200).json({
    success: true,
    message: 'Bookings retrieved successfully',
    data: {
      bookings: paginatedBookings,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(filteredBookings.length / limit),
        totalBookings: filteredBookings.length,
        hasNext: endIndex < filteredBookings.length,
        hasPrev: page > 1,
      },
    },
  });
});

/**
 * Get User Addresses
 * GET /api/dashboard/addresses
 */
const getAddresses = catchAsync(async (req, res, next) => {
  const user = req.user;

  logger.database('find', 'addresses', { 
    userId: user._id 
  });

  // Mock addresses data - in real app, this would come from database
  const addresses = [
    {
      id: 'addr_1',
      type: 'home',
      name: 'Home',
      fullAddress: 'B-204, Sunshine Apartments, MG Road, Koramangala, Bangalore - 560034',
      phone: '9876543210',
      isDefault: true,
      coordinates: {
        lat: 12.9279,
        lng: 77.6271,
      },
    },
    {
      id: 'addr_2',
      type: 'work',
      name: 'Office',
      fullAddress: 'Tech Park, Whitefield, Bangalore - 560066',
      phone: '9876543210',
      isDefault: false,
      coordinates: {
        lat: 12.9698,
        lng: 77.7500,
      },
    },
  ];

  res.status(200).json({
    success: true,
    message: 'Addresses retrieved successfully',
    data: {
      addresses,
    },
  });
});

/**
 * Get User Notifications
 * GET /api/dashboard/notifications
 */
const getNotifications = catchAsync(async (req, res, next) => {
  const user = req.user;
  const { page = 1, limit = 20, unread = false } = req.query;

  logger.database('find', 'notifications', { 
    userId: user._id, 
    unread, 
    page, 
    limit 
  });

  // Mock notifications data - in real app, this would come from database
  const allNotifications = [
    {
      id: 'notif_1',
      title: 'Booking Confirmed',
      message: 'Your kitchen cleaning service has been confirmed for March 20, 2024 at 10:00 AM',
      type: 'booking',
      read: false,
      createdAt: '2024-03-18T10:30:00Z',
      actionUrl: '/bookings/SH1006',
    },
    {
      id: 'notif_2',
      title: 'Service Completed',
      message: 'Your deep home cleaning service has been completed successfully. Rate your experience!',
      type: 'booking',
      read: false,
      createdAt: '2024-03-18T14:00:00Z',
      actionUrl: '/bookings/SH1005/rate',
    },
    {
      id: 'notif_3',
      title: 'Payment Successful',
      message: 'Payment of ₹2,099 for booking #SH1005 has been processed successfully',
      type: 'payment',
      read: true,
      createdAt: '2024-03-18T14:30:00Z',
      actionUrl: '/bookings/SH1005',
    },
    {
      id: 'notif_4',
      title: 'New Offer Available',
      message: 'Get 20% off on all cleaning services this weekend. Use code CLEAN20',
      type: 'promotion',
      read: true,
      createdAt: '2024-03-17T09:00:00Z',
      actionUrl: '/offers',
    },
    {
      id: 'notif_5',
      title: 'Professional Assigned',
      message: 'Rani Sharma has been assigned to your kitchen cleaning service',
      type: 'booking',
      read: true,
      createdAt: '2024-03-17T16:00:00Z',
      actionUrl: '/bookings/SH1006',
    },
  ];

  // Filter by unread status
  let filteredNotifications = allNotifications;
  if (unread === 'true') {
    filteredNotifications = allNotifications.filter(notif => !notif.read);
  }

  // Pagination
  const startIndex = (page - 1) * limit;
  const endIndex = startIndex + parseInt(limit);
  const paginatedNotifications = filteredNotifications.slice(startIndex, endIndex);

  res.status(200).json({
    success: true,
    message: 'Notifications retrieved successfully',
    data: {
      notifications: paginatedNotifications,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(filteredNotifications.length / limit),
        totalNotifications: filteredNotifications.length,
        unreadCount: allNotifications.filter(n => !n.read).length,
      },
    },
  });
});

/**
 * Mark Notification as Read
 * PATCH /api/dashboard/notifications/:id/read
 */
const markNotificationRead = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const user = req.user;

  logger.database('update', 'notifications', { 
    userId: user._id, 
    notificationId: id 
  });

  // In real app, this would update the database
  // await Notification.findOneAndUpdate({ _id: id, userId: user._id }, { read: true });

  res.status(200).json({
    success: true,
    message: 'Notification marked as read',
  });
});

/**
 * Get User Settings
 * GET /api/dashboard/settings
 */
const getSettings = catchAsync(async (req, res, next) => {
  const user = req.user;

  logger.database('find', 'settings', { 
    userId: user._id 
  });

  // Mock settings data - in real app, this would come from database
  const settings = {
    profile: {
      name: user.name,
      email: user.email,
      phone: user.phone,
      avatar: user.avatar,
    },
    preferences: {
      language: 'en',
      currency: 'INR',
      notifications: {
        email: true,
        sms: true,
        push: true,
        marketing: false,
      },
      privacy: {
        shareData: false,
        showProfile: true,
      },
    },
    security: {
      twoFactorEnabled: false,
      lastPasswordChange: user.updatedAt,
      activeSessions: 2,
    },
  };

  res.status(200).json({
    success: true,
    message: 'Settings retrieved successfully',
    data: settings,
  });
});

module.exports = {
  getOverview,
  getBookings,
  getAddresses,
  getNotifications,
  markNotificationRead,
  getSettings,
};
