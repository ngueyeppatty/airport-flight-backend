import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const userResponse = async (user) => {
  const response = {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    token: signToken(user._id),
  };
  
  // If user is airport_admin, populate airport info
  if (user.role === 'airport_admin' && user.airport) {
    const Airport = (await import('../models/Airport.js')).default;
    const airport = await Airport.findById(user.airport).select('name code city');
    response.airport = airport;
  }
  
  return response;
};

// POST /api/auth/register (public)
export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  
  const exists = await User.findOne({ email });
  if (exists) {
    res.status(400);
    throw new Error('This email is already registered');
  }
  
  // role is NOT read from the request: everyone who registers is a passenger
  const user = await User.create({ name, email, password });
  res.status(201).json(await userResponse(user));
});

// POST /api/auth/login (public)
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    res.status(401);
    throw new Error('Invalid email or password');
  }
  
  res.json(await userResponse(user));
});

// GET /api/auth/me (needs login)
export const getMe = asyncHandler(async (req, res) => {
  const response = {
    _id: req.user._id,
    name: req.user.name,
    email: req.user.email,
    role: req.user.role,
  };
  
  if (req.user.role === 'airport_admin' && req.user.airport) {
    const Airport = (await import('../models/Airport.js')).default;
    const airport = await Airport.findById(req.user.airport).select('name code city');
    response.airport = airport;
  }
  
  res.json(response);
});