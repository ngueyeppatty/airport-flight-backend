import ActivityLog from '../models/ActivityLog.js';
import Notification from '../models/Notification.js';


// Record an activity
export const logActivity = async ({
  user,
  action,
  resource,
  resourceId,
  details,
  req,
}) => {
  try {
    await ActivityLog.create({
      user,
      action,
      resource,
      resourceId,
      details,
      ipAddress:
        req?.ip ||
        req?.headers?.['x-forwarded-for'] ||
        req?.connection?.remoteAddress,

      userAgent: req?.headers?.['user-agent'],
    });
  } catch (error) {
    console.error('Failed to log activity:', error);
  }
};


// Create a notification for a particular user
export const createNotification = async ({
  user,
  title,
  message,
  type = 'info',
  resource,
  resourceId,
}) => {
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