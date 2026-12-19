import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Airport from '../models/Airport.js';
import Route from '../models/Route.js';
import Aircraft from '../models/Aircraft.js';
import Flight from '../models/Flight.js';
import Airline from '../models/Airline.js';

if (process.env.NODE_ENV === 'production') {
  console.error('Refusing to seed: NODE_ENV is production');
  process.exit(1);
}

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;
const midnight = new Date(); 
midnight.setUTCHours(0, 0, 0, 0);

// day 0 = today, day 1 = tomorrow, time = "HH:MM" in UTC
const at = (day, time) => {
  const [h, m] = time.split(':').map(Number);
  return new Date(midnight.getTime() + day * DAY + (h * 60 + m) * MINUTE);
};

const GATES = ['A1', 'A2', 'B1', 'B2'];

const AIRPORTS = [
  { code: 'DLA', name: 'Douala International Airport', city: 'Douala', country: 'Cameroon', terminals: 2, isHub: true },
  { code: 'NSI', name: 'Yaounde Nsimalen Airport', city: 'Yaounde', country: 'Cameroon', terminals: 1 },
  { code: 'LOS', name: 'Murtala Muhammed Airport', city: 'Lagos', country: 'Nigeria', terminals: 2 },
  { code: 'CDG', name: 'Charles de Gaulle Airport', city: 'Paris', country: 'France', terminals: 3, isHub: true },
  { code: 'AMS', name: 'Schiphol Airport', city: 'Amsterdam', country: 'Netherlands', terminals: 1 },
  { code: 'BRU', name: 'Brussels Airport', city: 'Brussels', country: 'Belgium', terminals: 1 },
  { code: 'IST', name: 'Istanbul Airport', city: 'Istanbul', country: 'Turkey', terminals: 2, isHub: true },
  { code: 'FRA', name: 'Frankfurt Airport', city: 'Frankfurt', country: 'Germany', terminals: 2 },
  { code: 'LHR', name: 'Heathrow Airport', city: 'London', country: 'United Kingdom', terminals: 4 },
  { code: 'JNB', name: 'O. R. Tambo International Airport', city: 'Johannesburg', country: 'South Africa', terminals: 2 },
];

// [from, to, distanceKm, durationMin]  (each pair is created in both directions)
const ROUTES = [
  ['DLA', 'NSI', 250, 50],
  ['DLA', 'LOS', 650, 90],
  ['DLA', 'CDG', 5200, 400],
  ['DLA', 'BRU', 5300, 400],
  ['DLA', 'IST', 4700, 420],
  ['DLA', 'JNB', 3900, 330],
  ['LOS', 'LHR', 5000, 380],
  ['BRU', 'CDG', 260, 60],
  ['CDG', 'AMS', 430, 75],
  ['AMS', 'FRA', 365, 65],
  ['FRA', 'IST', 1870, 195],
];

const AIRCRAFT = [
  { registration: 'TJ-ABC', model: 'Boeing 737-800', capacity: 162 },
  { registration: 'TJ-DEF', model: 'Airbus A320', capacity: 180 },
  { registration: 'TJ-GHI', model: 'ATR 72-600', capacity: 70 },
  { registration: 'TJ-JKL', model: 'Airbus A330-200', capacity: 250 },
  { registration: 'TJ-PQR', model: 'Airbus A319', capacity: 144 },
  { registration: 'TJ-MNO', model: 'Boeing 737-700', capacity: 140, status: 'maintenance' },
];

const AIRLINES = [
  { name: 'SkyBridge Airways', code: 'SBA', country: 'USA', email: 'contact@skybridge.com', status: 'active' },
  { name: 'Atlantic Wings', code: 'ATW', country: 'UK', email: 'info@atlanticwings.com', status: 'active' },
  { name: 'Horizon Air', code: 'HZA', country: 'France', email: 'support@horizonair.fr', status: 'inactive' },
  { name: 'BluePeak Airlines', code: 'BPA', country: 'Canada', email: 'hello@bluepeak.ca', status: 'active' },
  { name: 'Emirates', code: 'UAE', country: 'UAE', email: 'contact@emirates.com', status: 'active' },
  { name: 'Qatar Airways', code: 'QTR', country: 'Qatar', email: 'info@qatarairways.com', status: 'active' },
  { name: 'Lufthansa', code: 'DLH', country: 'Germany', email: 'service@lufthansa.com', status: 'active' },
  { name: 'Turkish Airlines', code: 'THY', country: 'Turkey', email: 'info@thy.com', status: 'active' },
];

// [flight number, aircraft, from, to, departure time, price]
const DAILY_PLAN = [
  ['SG 101', 'TJ-ABC', 'DLA', 'CDG', '08:00', 520],
  ['SG 102', 'TJ-ABC', 'CDG', 'DLA', '16:00', 540],
  ['SG 201', 'TJ-DEF', 'DLA', 'BRU', '10:00', 480],
  ['SG 202', 'TJ-DEF', 'BRU', 'DLA', '18:00', 500],
  ['SG 301', 'TJ-GHI', 'DLA', 'NSI', '07:00', 60],
  ['SG 302', 'TJ-GHI', 'NSI', 'DLA', '09:00', 60],
  ['SG 303', 'TJ-GHI', 'DLA', 'NSI', '17:00', 65],
  ['SG 304', 'TJ-GHI', 'NSI', 'DLA', '19:00', 65],
  ['SG 401', 'TJ-JKL', 'LOS', 'LHR', '06:00', 450],
  ['SG 402', 'TJ-JKL', 'LHR', 'LOS', '14:00', 470],
  ['SG 501', 'TJ-PQR', 'BRU', 'CDG', '18:30', 90],
  ['SG 502', 'TJ-PQR', 'CDG', 'BRU', '21:00', 90],
];

const seed = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected. Clearing old data...');
  
  // 1. Clear old data
  await Promise.all([User, Flight, Route, Aircraft, Airport, Airline].map((M) => M.deleteMany({})));

  // 2. Insert Airports & create map (MUST happen before creating Airport Admin)
  const airports = await Airport.insertMany(AIRPORTS.map((a) => ({ ...a, gates: GATES })));
  const airportId = Object.fromEntries(airports.map((a) => [a.code, a._id]));

  // 3. Insert Routes
  const routeDocs = ROUTES.flatMap(([a, b, distanceKm, durationMin]) => [
    { origin: airportId[a], destination: airportId[b], distanceKm, durationMin },
    { origin: airportId[b], destination: airportId[a], distanceKm, durationMin },
  ]);
  const routes = await Route.insertMany(routeDocs);
  const routeOf = (from, to) =>
    routes.find((r) => r.origin.equals(airportId[from]) && r.destination.equals(airportId[to]));

  // 4. Insert Aircraft
  const aircraft = await Aircraft.insertMany(AIRCRAFT);
  const aircraftOf = Object.fromEntries(aircraft.map((a) => [a.registration, a._id]));

  // 5. Insert Airlines
  await Airline.insertMany(AIRLINES);

  // 6. Create Users (Now airportId['DLA'] is safely available)
  // await User.create({ 
  //   name: 'Airport Admin', 
  //   email: 'airport@aerolink.test', 
  //   password: 'Airport123!', 
  //   role: 'airport_admin', 
  //   airport: airportId['DLA'] // Assign to Douala airport
  // });
  
  await User.create({ 
    name: 'Super Admin', 
    email: 'admin@skyvista.com', 
    password: 'Admin123!', 
    role: 'super_admin' 
  });
  
  // await User.create({ 
  //   name: 'Test Passenger', 
  //   email: 'passenger@aerolink.test', 
  //   password: 'Passenger123!' 
  // });

  // 7. Insert Flights
  const flights = [];
  [0, 1].forEach((day) => { // today and tomorrow
    DAILY_PLAN.forEach(([flightNumber, reg, from, to, time, price], i) => {
      const route = routeOf(from, to);
      const departureTime = at(day, time);
      flights.push({
        flightNumber,
        airline: 'Sahel Gate Airways',
        route: route._id,
        aircraft: aircraftOf[reg],
        gate: GATES[i % GATES.length],
        terminal: String((i % 2) + 1),
        price,
        departureTime,
        arrivalTime: new Date(departureTime.getTime() + route.durationMin * MINUTE),
        statusHistory: [{ status: 'scheduled' }],
      });
    });
  });
  await Flight.insertMany(flights);

  console.log(`Done: ${airports.length} airports, ${routes.length} routes, ${aircraft.length} aircraft, ${flights.length} flights, ${AIRLINES.length} airlines`);
  console.log(' Super Admin: admin@skyvista.com /Admin123!');
  console.log(' Airport Admin: airport@aerolink.test / Airport123!');
  console.log(' Passenger: passenger@aerolink.test / Passenger123!');
  
  await mongoose.disconnect();
};

seed().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});