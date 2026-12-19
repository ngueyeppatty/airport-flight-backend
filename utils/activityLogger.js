import ActivityLog from '../models/ActivityLog.js';
import Notification from '../models/Notification.js';

/**
 * Log an activity
 * @param {Object} options - { user, action, resource, resourceId, details, req }
 */
export const logActivity = async ({ user, action, resource, resourceId, details, req }) => {
  try {
    await ActivityLog.create({
      user,
      action,
      resource,
      resourceId,
      details,
      ipAddress: req?.ip || req?.headers?.['x-forwarded-for'] || req?.connection?.remoteAddress,
      userAgent: req?.headers?.['user-agent'],
    });
  } catch (error) {
    console.error('Failed to log activity:', error);
  }
};

/**
 * Create a notification for a user
 * @param {Object} options - { user, title, message, type, resource, resourceId }
 */
export const createNotification = async ({ user, title, message, type = 'info', resource, resourceId }) => {
  try {
    await Notification.create({
      user,
      title,
      message,
      type,
      resource,
      resourceId,
    });
  } catch (error) {
    console.error('Failed to create notification:', error);
  }
};

/**
 * Notify all admins about an activity
 */
export const notifyAdmins = async ({ title, message, type = 'info', resource, resourceId }) => {
  try {
    const User = (await import('../models/User.js')).default;
    const admins = await User.find({ role: { $in: ['admin', 'superadmin', 'airport_admin'] } }).select('_id');
    
    const notifications = admins.map(admin => ({
      user: admin._id,
      title,
      message,
      type,
      resource,
      resourceId,
    }));
    
    if (notifications.length > 0) {
      await Notification.insertMany(notifications);
    }
  } catch (error) {
    console.error('Failed to notify admins:', error);
  }
};