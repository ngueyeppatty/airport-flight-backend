import Flight from '../models/Flight.js';
import Aircraft from '../models/Aircraft.js';
import Airport from '../models/Airport.js';
import Route from '../models/Route.js';
import { RULES } from '../config/rules.js';
import { HttpError } from './HttpError.js';

const MINUTE = 60 * 1000;
const hhmm = (date) => `${new Date(date).toISOString().slice(11, 16)} UTC`;
const codeOf = async (airportId) => (await Airport.findById(airportId).select('code'))?.code ?? '???';

// candidate = { route, aircraft, gate, departureTime, arrivalTime }
// route is a Route document, the two times are Date objects
// excludeId = the flight being edited, so it is not compared with itself
export const checkConflicts = async (candidate, excludeId = null) => {
  const { route, aircraft: aircraftId, gate, departureTime, arrivalTime } = candidate;

  // every question below ignores cancelled flights and the flight being edited
  const others = { status: { $ne: 'cancelled' } };
  if (excludeId) others._id = { $ne: excludeId };

  // Rule: the aircraft must exist and be active
  const aircraft = await Aircraft.findById(aircraftId);
  if (!aircraft) throw new HttpError(400, 'Aircraft not found');
  if (aircraft.status !== 'active') {
    throw new HttpError(409, `Aircraft ${aircraft.registration} is ${aircraft.status} and cannot be scheduled`);
  }

  // Rule: the gate must exist at the origin airport (if the airport lists its gates)
  const airport = await Airport.findById(route.origin);
  if (airport && airport.gates.length > 0 && !airport.gates.includes(gate)) {
    throw new HttpError(400, `Gate ${gate} does not exist at ${airport.code}. Choose one of: ${airport.gates.join(', ')}`);
  }

  // Rules: overlap and turnaround (the other flight is stretched by the turnaround time)
  const buffer = RULES.TURNAROUND_MIN * MINUTE;
  const clash = await Flight.findOne({
    ...others,
    aircraft: aircraftId,
    departureTime: { $lt: new Date(arrivalTime.getTime() + buffer) },
    arrivalTime: { $gt: new Date(departureTime.getTime() - buffer) },
  });
  if (clash) {
    const trulyOverlaps = clash.departureTime < arrivalTime && clash.arrivalTime > departureTime;
    const when = `${clash.flightNumber} from ${hhmm(clash.departureTime)} to ${hhmm(clash.arrivalTime)}`;
    throw new HttpError(409, trulyOverlaps
      ? `Aircraft ${aircraft.registration} is already on ${when}`
      : `Aircraft ${aircraft.registration} needs ${RULES.TURNAROUND_MIN} minutes between flights; it is on ${when}`);
  }

  // Rule: position. Where did the aircraft land last, and where does it leave next?
  const previous = await Flight.findOne({ ...others, aircraft: aircraftId, arrivalTime: { $lte: departureTime } })
    .sort({ arrivalTime: -1 })
    .populate('route');
  if (previous && !previous.route.destination.equals(route.origin)) {
    throw new HttpError(409,
      `Aircraft ${aircraft.registration} lands at ${await codeOf(previous.route.destination)} on ${previous.flightNumber}, so it cannot leave from ${await codeOf(route.origin)}`);
  }

  const next = await Flight.findOne({ ...others, aircraft: aircraftId, departureTime: { $gte: arrivalTime } })
    .sort({ departureTime: 1 })
    .populate('route');
  if (next && !next.route.origin.equals(route.destination)) {
    throw new HttpError(409,
      `Aircraft ${aircraft.registration} is due to leave ${await codeOf(next.route.origin)} on ${next.flightNumber}, but this flight lands at ${await codeOf(route.destination)}`);
  }

  // Rule: gate overlap. Same airport, same gate, departures too close together
  const routesFromHere = await Route.find({ origin: route.origin }).distinct('_id');
  const window = RULES.GATE_WINDOW_MIN * MINUTE;
  const gateClash = await Flight.findOne({
    ...others,
    route: { $in: routesFromHere },
    gate,
    departureTime: {
      $gt: new Date(departureTime.getTime() - window),
      $lt: new Date(departureTime.getTime() + window),
    },
  });
  if (gateClash) {
    throw new HttpError(409, `Gate ${gate} at ${await codeOf(route.origin)} is used by ${gateClash.flightNumber} at ${hhmm(gateClash.departureTime)}`);
  }
};