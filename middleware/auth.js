import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { asyncHandler } from './asyncHandler.js';

// Guard 1: you must be logged in
export const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401);
    throw new Error('Not logged in');
  }
  
  const token = header.split(' ')[1];
  let decoded;
  
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    res.status(401);
    throw new Error('Token is invalid or expired');
  }
  
  const user = await User.findById(decoded.id);
  if (!user) {
    res.status(401);
    throw new Error('This user no longer exists');
  }
  
  req.user = user;
  next();
});

// Guard 2: you must be an admin (always used AFTER protect)
export const adminOnly = (req, res, next) => {
  if (req.user && ['admin', 'superadmin', 'airport_admin'].includes(req.user.role)) {
    return next();
  }
  res.status(403);
  throw new Error('Admins only');
};

// Flexible role guard
export const allowRoles = (...roles) => (req, res, next) => {
  if (req.user && roles.includes(req.user.role)) {
    return next();
  }
  res.status(403);
  throw new Error('You do not have permission to do this');
};