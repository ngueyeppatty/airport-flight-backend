import Notification from '../models/Notification.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { getPaging } from '../utils/pagination.js';

// GET /api/notifications
export const getNotifications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPaging(req.query, 20);
  
  const filter = { user: req.user._id };
  
  // Filter by read status
  if (req.query.read !== undefined) {
    filter.read = req.query.read === 'true';
  }
  
  const [data, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ user: req.user._id, read: false }),
  ]);
  
  res.json({ data, page, pages: Math.ceil(total / limit) || 1, total, unreadCount });
});

// PATCH /api/notifications/:id/read
export const markAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOne({
    _id: req.params.id,
    user: req.user._id,
  });
  
  if (!notification) {
    res.status(404);
    throw new Error('Notification not found');
  }
  
  notification.read = true;
  notification.readAt = new Date();
  await notification.save();
  
  res.json(notification);
});

// PATCH /api/notifications/read-all
export const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { user: req.user._id, read: false },
    { read: true, readAt: new Date() }
  );
  
  res.json({ message: 'All notifications marked as read' });
});

// DELETE /api/notifications/:id
export const deleteNotification = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });
  
  if (!notification) {
    res.status(404);
    throw new Error('Notification not found');
  }
  
  res.json({ message: 'Notification deleted' });
});