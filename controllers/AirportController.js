import Airport from '../models/Airport.js';
import Route from '../models/Route.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { HttpError } from '../utils/HttpError.js';
import { getPaging } from '../utils/pagination.js';

const FIELDS = ['name', 'code', 'city', 'country', 'terminals', 'gates', 'isHub', 'status'];

// GET /api/airports?search=&status=&page=&limit=   (or ?all=true for dropdowns)
// Update getAirports
export const getAirports = asyncHandler(async (req, res) => {
  const filter = {};
  
  // Airport admin can only see their own airport
  if (req.user?.role === 'airport_admin' && req.user.airport) {
    filter._id = req.user.airport;
  }
  
  if (req.query.status) filter.status = String(req.query.status);
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(String(req.query.search)), 'i');
    filter.$or = [{ name: rx }, { code: rx }, { city: rx }];
  }
  
  if (req.query.all === 'true') {
    const data = await Airport.find(filter).sort('code');
    return res.json({ data, page: 1, pages: 1, total: data.length });
  }
  
  const { page, limit, skip } = getPaging(req.query);
  const [data, total] = await Promise.all([
    Airport.find(filter).sort('name').skip(skip).limit(limit),
    Airport.countDocuments(filter),
  ]);
  
  res.json({ data, page, pages: Math.ceil(total / limit) || 1, total });
});
// GET /api/airports/:id
export const getAirport = asyncHandler(async (req, res) => {
  const airport = await Airport.findById(req.params.id);
  if (!airport) throw new HttpError(404, 'Airport not found');
  res.json(airport);
});

// POST /api/airports   (admin)
export const createAirport = asyncHandler(async (req, res) => {
  const values = {};
  FIELDS.forEach((f) => { if (req.body[f] !== undefined) values[f] = req.body[f]; });
  const airport = await Airport.create(values);
  res.status(201).json(airport);
});

// PUT /api/airports/:id   (admin)
export const updateAirport = asyncHandler(async (req, res) => {
  const airport = await Airport.findById(req.params.id);
  if (!airport) throw new HttpError(404, 'Airport not found');
  FIELDS.forEach((f) => { if (req.body[f] !== undefined) airport[f] = req.body[f]; });
  await airport.save();
  res.json(airport);
});

// DELETE /api/airports/:id   (admin)
export const deleteAirport = asyncHandler(async (req, res) => {
  const airport = await Airport.findById(req.params.id);
  if (!airport) throw new HttpError(404, 'Airport not found');

  const used = await Route.exists({ $or: [{ origin: airport._id }, { destination: airport._id }] });
  if (used) throw new HttpError(409, 'This airport is used by a route. Delete those routes first.');

  await airport.deleteOne();
  res.json({ message: 'Airport deleted' });
});