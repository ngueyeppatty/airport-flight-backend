import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import connectDB from './config/db.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import morgan from 'morgan';
import { accessLogStream, logInfo, logError } from './utils/logger.js';
import activityLogRoutes from './routes/activityLogRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';

import authRoutes from './Routes/auth.js';
import airportRoutes from './Routes/airport.js';
import routeRoutes from './Routes/routes.js';
import aircraftRoutes from './Routes/aircraft.js';
import flightRoutes from './Routes/flight.js';
import searchRoutes from './Routes/searchRoutes.js';
import airlineRoutes from './Routes/airline.js';
import activityLogRoutes from './Routes/activity.js';
import notificationRoutes from './Routes/notifications.js';

const app = express();

// only your React app may call this API from a browser
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json());
app.use(morgan('dev'));  
app.use(morgan('combined', { stream: accessLogStream }));
app.get('/api/server', (req, res) => {
  res.json({ status: 'ok', message: 'Flight scheduler API is running' });
});

app.use('/api/auth', authRoutes);
app.use('/api/airports', airportRoutes);
app.use('/api/routes', routeRoutes);
app.use('/api/aircraft', aircraftRoutes);
app.use('/api/flights', flightRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/airlines', airlineRoutes); 
app.use('/api/activity-logs', activityLogRoutes);
app.use('/api/notifications', notificationRoutes);

// these two MUST stay last
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

process.on('unhandledRejection', (reason) => logError('Unhandled promise rejection', reason));
process.on('uncaughtException', (err) => {
  logError('Uncaught exception, shutting down', err);
  process.exit(1);
});

connectDB().then(() => {
  app.listen(PORT, () => logInfo(`Server running on port ${PORT}`));
});