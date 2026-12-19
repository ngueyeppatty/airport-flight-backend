import { logInfo, logError } from '../utils/logger.js';

// Runs when no route matched the URL
export const notFound = (req, res, next) => {
  res.status(404);
  next(new Error(`Not found: ${req.method} ${req.originalUrl}`));
};

// Runs whenever something calls next(error) or throws inside asyncHandler
export const errorHandler = (err, req, res, next) => {
  // 1. which status code?  HttpError has .status, auth code used res.status(), else 500
  let status = err.status || (res.statusCode !== 200 ? res.statusCode : 500);
  let message = err.message || 'Server error';

  // 2. translate database and parser errors into friendly ones
  if (err.name === 'ValidationError') {
    status = 400;                                   // a required field is missing, a number is too small...
    message = Object.values(err.errors).map((e) => e.message).join('. ');
  } else if (err.name === 'CastError') {
    status = 400;                                   // e.g. /api/flights/abc is not a real id
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.code === 11000) {
    status = 409;                                   // a unique field already exists
    const field = Object.keys(err.keyValue || {})[0] || 'value';
    message = `This ${field} already exists`;
  } else if (err.type === 'entity.parse.failed') {
    status = 400;                                   // the JSON sent by the client is broken
    message = 'The request body is not valid JSON';
  }

  // 3. real crashes: log for you, hide the details from visitors in production
 const where = `${req.method} ${req.originalUrl}`;
if (status >= 500) {
  logError(`${status} ${where} - ${err.message}`, err);   // full trace in error.log
  if (process.env.NODE_ENV === 'production') message = 'Something went wrong on the server';
} else {
  logInfo(`${status} ${where} - ${message}`);              // short line in app.log
}

  res.status(status).json({ message });
};