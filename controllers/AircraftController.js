import Aircraft from '../models/Aircraft.js';
import Flight from '../models/Flight.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { HttpError } from '../utils/HttpError.js';

const FIELDS = ['registration', 'model', 'capacity', 'status'];

// GET /api/aircraft   (admin)
export const getAircraft = asyncHandler(async (req, res) => {
  const filter = req.query.status ? { status: String(req.query.status) } : {};
  const data = await Aircraft.find(filter).sort('registration');
  res.json({ data, page: 1, pages: 1, total: data.length });
});

// GET /api/aircraft/:id
export const getAircraftById = asyncHandler(async (req, res) => {
    const aircraft = await Aircraft.findById(req.params.id);

    if (!aircraft) {
        res.status(404);
        throw new Error('Aircraft not found');
    }

    res.json(aircraft);
});

// POST /api/aircraft   (admin)
export const createAircraft = asyncHandler(async (req, res) => {
  const values = {};
  FIELDS.forEach((f) => { if (req.body[f] !== undefined) values[f] = req.body[f]; });
  res.status(201).json(await Aircraft.create(values));
});

// PUT /api/aircraft/:id   (admin)
export const updateAircraft = asyncHandler(async (req, res) => {
  const aircraft = await Aircraft.findById(req.params.id);
  if (!aircraft) throw new HttpError(404, 'Aircraft not found');
  FIELDS.forEach((f) => { if (req.body[f] !== undefined) aircraft[f] = req.body[f]; });
  await aircraft.save();
  res.json(aircraft);
});

// DELETE /api/aircraft/:id   (admin)
export const deleteAircraft = asyncHandler(async (req, res) => {
  const aircraft = await Aircraft.findById(req.params.id);
  if (!aircraft) throw new HttpError(404, 'Aircraft not found');

  const upcoming = await Flight.exists({
    aircraft: aircraft._id,
    status: { $in: ['scheduled', 'boarding', 'delayed'] },
  });
  if (upcoming) throw new HttpError(409, 'This aircraft is assigned to flights that have not departed.');

  await aircraft.deleteOne();
  res.json({ message: 'Aircraft deleted' });
});