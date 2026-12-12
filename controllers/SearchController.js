import mongoose from 'mongoose';
import Airport from '../models/Airport.js';
import Route from '../models/Route.js';
import Flight from '../models/Flight.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { HttpError } from '../utils/HttpError.js';
import { RULES } from '../config/rules.js';
import { flightPopulate } from '../utils/populate.js';
import { shortestPath } from '../utils/graph.js';

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;
const BOOKABLE = { status: { $in: ['scheduled', 'delayed', 'boarding'] } };

// accepts an id or a 3-letter code like "dla"
const findAirport = async (value) => {
  const text = String(value || '').trim();
  const airport = mongoose.isValidObjectId(text)
    ? await Airport.findById(text)
    : await Airport.findOne({ code: text.toUpperCase() });
  if (!airport) throw new HttpError(404, `Airport "${text}" not found`);
  return airport;
};

// GET /api/search/flights?origin=DLA&destination=CDG&date=2026-12-20
export const searchFlights = asyncHandler(async (req, res) => {
  const { origin, destination, date } = req.query;
  if (!origin || !destination || !date) {
    throw new HttpError(400, 'origin, destination and date are required');
  }
  const from = await findAirport(origin);
  const to = await findAirport(destination);
  if (from._id.equals(to._id)) throw new HttpError(400, 'Origin and destination must be different');

  const dayStart = new Date(`${String(date)}T00:00:00.000Z`);
  if (Number.isNaN(dayStart.getTime())) throw new HttpError(400, 'date must look like 2026-12-20');
  const dayEnd = new Date(dayStart.getTime() + DAY);
  const today = { $gte: dayStart, $lt: dayEnd };

  // A. direct flights: one road
  const directRoutes = await Route.find({ origin: from._id, destination: to._id }).distinct('_id');
  const direct = await Flight.find({ ...BOOKABLE, route: { $in: directRoutes }, departureTime: today })
    .sort('departureTime')
    .populate(flightPopulate);

  // B. one stop: two roads. Find the cities that can be the middle stop.
  const firstRoutes = await Route.find({ origin: from._id, destination: { $ne: to._id } });
  const secondRoutes = await Route.find({
    destination: to._id,
    origin: { $in: firstRoutes.map((r) => r.destination) },
  });
  const stops = new Set(secondRoutes.map((r) => String(r.origin)));
  const firstRouteIds = firstRoutes.filter((r) => stops.has(String(r.destination))).map((r) => r._id);

  const firstLegs = await Flight.find({ ...BOOKABLE, route: { $in: firstRouteIds }, departureTime: today })
    .populate(flightPopulate);
  // the second flight may leave the next morning, so we look a bit beyond midnight
  const secondLegs = await Flight.find({
    ...BOOKABLE,
    route: { $in: secondRoutes.map((r) => r._id) },
    departureTime: { $gte: dayStart, $lt: new Date(dayEnd.getTime() + RULES.MAX_CONNECTION_MIN * MINUTE) },
  }).populate(flightPopulate);

  const connections = [];
  for (const first of firstLegs) {
    for (const second of secondLegs) {
      // the second flight must leave from the airport where the first one landed
      if (String(first.route.destination._id) !== String(second.route.origin._id)) continue;
      const layoverMin = (second.departureTime - first.arrivalTime) / MINUTE;
      if (layoverMin < RULES.MIN_CONNECTION_MIN || layoverMin > RULES.MAX_CONNECTION_MIN) continue;
      connections.push({
        first,
        second,
        layoverMin,
        totalMin: (second.arrivalTime - first.departureTime) / MINUTE,
      });
    }
  }
  connections.sort((a, b) => a.totalMin - b.totalMin);   // quickest journey first

  res.json({ origin: from, destination: to, date: String(date), direct, connections });
});

// GET /api/search/path?from=DLA&to=CDG
export const searchPath = asyncHandler(async (req, res) => {
  const from = await findAirport(req.query.from);
  const to = await findAirport(req.query.to);
  if (from._id.equals(to._id)) throw new HttpError(400, 'Choose two different airports');

  const routes = await Route.find().select('origin destination durationMin');
  const result = shortestPath(routes, String(from._id), String(to._id));
  if (!result) throw new HttpError(404, 'No chain of routes connects these airports');

  const airports = await Airport.find({ _id: { $in: result.airports } }).select('name code city country');
  const byId = new Map(airports.map((a) => [String(a._id), a]));
  res.json({
    totalMinutes: result.totalMinutes,
    stops: result.airports.map((id) => byId.get(id)),
  });
});