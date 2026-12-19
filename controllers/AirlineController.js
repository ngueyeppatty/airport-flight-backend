import Airline from '../models/Airline.js';
import Flight from '../models/Flight.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { HttpError } from '../utils/HttpError.js';
import { getPaging } from '../utils/pagination.js';

const FIELDS = ['name', 'code', 'country', 'email', 'status'];
const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// GET /api/airlines?search=&status=&page=&limit= (or ?all=true for dropdowns)
export const getAirlines = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = String(req.query.status);
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(String(req.query.search)), 'i');
    filter.$or = [{ name: rx }, { code: rx }, { country: rx }];
  }

  if (req.query.all === 'true') {
    const data = await Airline.find(filter).sort('name');
    return res.json({ data, page: 1, pages: 1, total: data.length });
  }

  const { page, limit, skip } = getPaging(req.query);
  const [data, total] = await Promise.all([
    Airline.find(filter).sort('name').skip(skip).limit(limit),
    Airline.countDocuments(filter),
  ]);
  res.json({ data, page, pages: Math.ceil(total / limit) || 1, total });
});

// GET /api/airlines/:id
export const getAirline = asyncHandler(async (req, res) => {
  const airline = await Airline.findById(req.params.id);
  if (!airline) throw new HttpError(404, 'Airline not found');
  res.json(airline);
});

// POST /api/airlines (admin)
export const createAirline = asyncHandler(async (req, res) => {
  const values = {};
  FIELDS.forEach((f) => {
    if (req.body[f] !== undefined) values[f] = req.body[f];
  });
  const airline = await Airline.create(values);
  res.status(201).json(airline);
});

// PUT /api/airlines/:id (admin)
export const updateAirline = asyncHandler(async (req, res) => {
  const airline = await Airline.findById(req.params.id);
  if (!airline) throw new HttpError(404, 'Airline not found');
  FIELDS.forEach((f) => {
    if (req.body[f] !== undefined) airline[f] = req.body[f];
  });
  await airline.save();
  res.json(airline);
});

// DELETE /api/airlines/:id (admin)
export const deleteAirline = asyncHandler(async (req, res) => {
  const airline = await Airline.findById(req.params.id);
  if (!airline) throw new HttpError(404, 'Airline not found');

  // Safety check: refuse to delete if flights use this airline name
  const used = await Flight.exists({ airline: airline.name });
  if (used) {
    throw new HttpError(
      409,
      'This airline is used by existing flights. Cancel or reassign those flights first.'
    );
  }

  await airline.deleteOne();
  res.json({ message: 'Airline deleted' });
});