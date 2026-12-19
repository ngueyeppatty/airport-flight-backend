
import Flight from '../models/Flight.js';
import Route from '../models/Route.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { HttpError } from '../utils/HttpError.js';
import { getPaging } from '../utils/pagination.js';
import { flightPopulate } from '../utils/populate.js';
import { checkConflicts } from '../utils/conflicts.js';
import { canChange } from '../utils/flightStatus.js';
import {
  logActivity,
  notifyAdmins,
} from '../utils/activityLogger.js';

const DAY = 24 * 60 * 60 * 1000;

const toDate = (value, label) => {
  const date = new Date(value);

  if (!value || Number.isNaN(date.getTime())) {
    throw new HttpError(400, `${label} is not a valid date and time`);
  }

  return date;
};

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Build database filters
const buildFilter = async (query) => {
  const filter = {};

  if (query.status) {
    filter.status = String(query.status);
  }

  if (query.search) {
    const rx = new RegExp(escapeRegex(String(query.search)), 'i');

    filter.$or = [
      { flightNumber: rx },
      { airline: rx },
    ];
  }

  let start = null;
  let end = null;

  if (query.date) {
    start = toDate(
      `${String(query.date)}T00:00:00.000Z`,
      'date'
    );

    end = new Date(start.getTime() + DAY);
  }

  if (query.from) {
    start = toDate(String(query.from), 'from');
  }

  if (query.to) {
    end = toDate(String(query.to), 'to');
  }

  if (start || end) {
    const field =
      query.type === 'arrivals'
        ? 'arrivalTime'
        : 'departureTime';

    filter[field] = {};

    if (start) filter[field].$gte = start;
    if (end) filter[field].$lt = end;
  }

  // Filter by airport
  if (query.airport) {
    const id = String(query.airport);

    let match = {
      $or: [
        { origin: id },
        { destination: id },
      ],
    };

    if (query.type === 'departures') {
      match = { origin: id };
    }

    if (query.type === 'arrivals') {
      match = { destination: id };
    }

    filter.route = {
      $in: await Route.find(match).distinct('_id'),
    };
  }

  return filter;
};

// Validate and prepare flight data
const prepareFlight = async (body, excludeId = null) => {
  const {
    flightNumber,
    airline,
    origin,
    destination,
    aircraft,
    gate,
    terminal,
    price,
  } = body;

  if (
    !flightNumber ||
    !airline ||
    !origin ||
    !destination ||
    !aircraft ||
    !gate
  ) {
    throw new HttpError(
      400,
      'Flight number, airline, origin, destination, aircraft and gate are required'
    );
  }

  const departureTime = toDate(
    body.departureTime,
    'Departure time'
  );

  const arrivalTime = toDate(
    body.arrivalTime,
    'Arrival time'
  );

  if (arrivalTime <= departureTime) {
    throw new HttpError(
      400,
      'Arrival must be after departure'
    );
  }

  const route = await Route.findOne({
    origin,
    destination,
  });

  if (!route) {
    throw new HttpError(
      400,
      'No route exists between these two airports. Create the route first.'
    );
  }

  const number = String(flightNumber)
    .trim()
    .toUpperCase();

  const cleanGate = String(gate).trim();

  // Check duplicate flight numbers on the same day
  const dayStart = new Date(
    Date.UTC(
      departureTime.getUTCFullYear(),
      departureTime.getUTCMonth(),
      departureTime.getUTCDate()
    )
  );

  const duplicate = await Flight.findOne({
    ...(excludeId
      ? { _id: { $ne: excludeId } }
      : {}),
    flightNumber: number,
    status: { $ne: 'cancelled' },
    departureTime: {
      $gte: dayStart,
      $lt: new Date(dayStart.getTime() + DAY),
    },
  });

  if (duplicate) {
    throw new HttpError(
      409,
      `Flight number ${number} is already used on that day`
    );
  }

  await checkConflicts(
    {
      route,
      aircraft,
      gate: cleanGate,
      departureTime,
      arrivalTime,
    },
    excludeId
  );

  return {
    flightNumber: number,
    airline,
    route: route._id,
    aircraft,
    gate: cleanGate,
    terminal: terminal ?? '',
    price: price ?? 0,
    departureTime,
    arrivalTime,
  };
};


// GET ALL FLIGHTS
export const getFlights = asyncHandler(async (req, res) => {
  const filter = await buildFilter(req.query);

  const { page, limit, skip } = getPaging(req.query);

  const sortField =
    req.query.type === 'arrivals'
      ? 'arrivalTime'
      : 'departureTime';

  const [data, total] = await Promise.all([
    Flight.find(filter)
      .sort(sortField)
      .skip(skip)
      .limit(limit)
      .populate(flightPopulate),

    Flight.countDocuments(filter),
  ]);

  res.json({
    data,
    page,
    pages: Math.ceil(total / limit) || 1,
    total,
  });
});


// GET SINGLE FLIGHT
export const getFlight = asyncHandler(async (req, res) => {
  const flight = await Flight.findById(req.params.id)
    .populate(flightPopulate);

  if (!flight) {
    throw new HttpError(404, 'Flight not found');
  }

  res.json(flight);
});


// CREATE FLIGHT
export const createFlight = asyncHandler(async (req, res) => {
  const data = await prepareFlight(req.body);

  if (data.departureTime < new Date()) {
    throw new HttpError(
      400,
      'Departure time is in the past'
    );
  }

  const flight = await Flight.create({
    ...data,
    statusHistory: [
      { status: 'scheduled' },
    ],
  });

  const populated = await flight.populate(flightPopulate);

  await notifyAdmins({
    title: 'New Flight Created',
    message: `Flight ${flight.flightNumber} has been scheduled`,
    type: 'info',
    resource: 'flight',
    resourceId: flight._id,
  });

  res.status(201).json(populated);
});


// UPDATE FLIGHT
export const updateFlight = asyncHandler(async (req, res) => {
  const flight = await Flight.findById(req.params.id);

  if (!flight) {
    throw new HttpError(404, 'Flight not found');
  }

  if (['departed', 'arrived'].includes(flight.status)) {
    throw new HttpError(
      409,
      `A ${flight.status} flight can no longer be edited`
    );
  }

  const data = await prepareFlight(
    req.body,
    flight._id
  );

  flight.set(data);

  await flight.save();

  res.json(
    await flight.populate(flightPopulate)
  );
});


// UPDATE FLIGHT STATUS
export const updateFlightStatus = asyncHandler(async (req, res) => {
  const flight = await Flight.findById(req.params.id)
    .populate('route');

  if (!flight) {
    throw new HttpError(404, 'Flight not found');
  }

  const { status } = req.body;

  if (!canChange(flight.status, status)) {
    throw new HttpError(
      400,
      `A ${flight.status} flight cannot become ${status}`
    );
  }

  const previousStatus = flight.status;

  flight.status = status;

  flight.statusHistory.push({ status });

  await flight.save();

  if (['delayed', 'cancelled'].includes(status)) {
    await notifyAdmins({
      title: `Flight ${status.charAt(0).toUpperCase() + status.slice(1)}`,
      message: `Flight ${flight.flightNumber} has been ${status}`,
      type: status === 'cancelled' ? 'error' : 'warning',
      resource: 'flight',
      resourceId: flight._id,
    });
  }

  res.json(
    await Flight.findById(flight._id)
      .populate(flightPopulate)
  );
});


// DELETE FLIGHT
export const deleteFlight = asyncHandler(async (req, res) => {
  const flight = await Flight.findById(req.params.id);

  if (!flight) {
    throw new HttpError(404, 'Flight not found');
  }

  if (!['scheduled', 'cancelled'].includes(flight.status)) {
    throw new HttpError(
      409,
      'Only scheduled or cancelled flights can be deleted'
    );
  }

  await flight.deleteOne();

  res.json({
    message: 'Flight deleted',
  });
});
