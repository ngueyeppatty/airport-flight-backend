import Route from '../models/Route.js';
import Airport from '../models/Airport.js';
import Flight from '../models/Flight.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { HttpError } from '../utils/HttpError.js';

const AIRPORT_INFO = 'name code city country';

const checkAirports = async (originId, destinationId) => {
  const [origin, destination] = await Promise.all([
    Airport.findById(originId),
    Airport.findById(destinationId),
  ]);
  if (!origin || !destination) throw new HttpError(400, 'Origin or destination airport not found');
  if (origin.status !== 'active' || destination.status !== 'active') {
    throw new HttpError(400, 'Both airports must be active');
  }
};

// GET /api/routes
export const getRoutes = asyncHandler(async (req, res) => {
  const data = await Route.find()
    .populate('origin', AIRPORT_INFO)
    .populate('destination', AIRPORT_INFO)
    .sort('createdAt');
  res.json({ data, page: 1, pages: 1, total: data.length });
});

// POST /api/routes   (admin)
export const createRoute = asyncHandler(async (req, res) => {
  const { origin, destination, distanceKm, durationMin } = req.body;
  await checkAirports(origin, destination);
  const route = await Route.create({ origin, destination, distanceKm, durationMin });
  res.status(201).json(route);
});

// PUT /api/routes/:id   (admin)
export const updateRoute = asyncHandler(async (req, res) => {
  const route = await Route.findById(req.params.id);
  if (!route) throw new HttpError(404, 'Route not found');

  const { origin, destination, distanceKm, durationMin } = req.body;
  await checkAirports(origin ?? route.origin, destination ?? route.destination);
  if (origin !== undefined) route.origin = origin;
  if (destination !== undefined) route.destination = destination;
  if (distanceKm !== undefined) route.distanceKm = distanceKm;
  if (durationMin !== undefined) route.durationMin = durationMin;
  await route.save();
  res.json(route);
});

// DELETE /api/routes/:id   (admin)
export const deleteRoute = asyncHandler(async (req, res) => {
  const route = await Route.findById(req.params.id);
  if (!route) throw new HttpError(404, 'Route not found');
  if (await Flight.exists({ route: route._id })) {
    throw new HttpError(409, 'Flights use this route. Delete or move them first.');
  }
  await route.deleteOne();
  res.json({ message: 'Route deleted' });
});