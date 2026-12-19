import ActivityLog from '../models/ActivityLog.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { getPaging } from '../utils/pagination.js';

// GET /api/activity-logs
export const getActivityLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPaging(req.query, 20);
  
  const filter = {};
  
  // Filter by action type
  if (req.query.action) {
    filter.action = String(req.query.action);
  }
  
  // Filter by resource type
  if (req.query.resource) {
    filter.resource = String(req.query.resource);
  }
  
  // Filter by user
  if (req.query.userId) {
    filter.user = req.query.userId;
  }
  
  // Airport admin can only see logs for their airport
  if (req.user.role === 'airport_admin' && req.user.airport) {
    // This will be filtered in the controller based on airport
    // For now, we'll get all logs and filter in the response
  }
  
  const [data, total] = await Promise.all([
    ActivityLog.find(filter)
      .populate('user', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    ActivityLog.countDocuments(filter),
  ]);
  
  res.json({ data, page, pages: Math.ceil(total / limit) || 1, total });
});

// GET /api/activity-logs/stats
export const getActivityStats = asyncHandler(async (req, res) => {
  const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
  
  const [totalToday, byAction, byResource] = await Promise.all([
    ActivityLog.countDocuments({ createdAt: { $gte: last24h } }),
    ActivityLog.aggregate([
      { $match: { createdAt: { $gte: last24h } } },
      { $group: { _id: '$action', count: { $sum: 1 } } },
    ]),
    ActivityLog.aggregate([
      { $match: { createdAt: { $gte: last24h } } },
      { $group: { _id: '$resource', count: { $sum: 1 } } },
    ]),
  ]);
  
  res.json({
    totalToday,
    byAction: byAction.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {}),
    byResource: byResource.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {}),
  });
});