const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const crypto = require('crypto');
const mongoose = require('mongoose');
const connectDB = require('./config/db');

// Load env vars (.env first, .env.example as fallback for missing keys)
require('./config/env');

// Connect to Database
connectDB();

const app = express();

app.set('trust proxy', 1);

// Request ID: echo a caller's x-request-id (trimmed) or make one; used in the header, error body and error log
app.use((req, res, next) => {
  req.id = String(req.get('x-request-id') || '').slice(0, 64) || crypto.randomUUID();
  res.set('X-Request-Id', req.id);
  // Every error body (validation 400s included) carries the request id so a report can be matched to the log line
  const json = res.json.bind(res);
  res.json = (body) =>
    res.statusCode >= 400 && body && typeof body === 'object' && !Array.isArray(body) && !body.requestId
      ? json({ ...body, requestId: req.id })
      : json(body);
  // One access-log line per request (path only, never the query string): id, method, path, status, ms
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    if (req.path === '/health' || req.path === '/ready') return;
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    console.log(`[${req.id}] ${req.method} ${req.path} ${res.statusCode} ${ms.toFixed(0)}ms`);
  });
  next();
});

// Security headers
app.use(helmet());

// Body parsing
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// CORS — native apps send no Origin header and are always allowed;
// browser origins must be listed in CORS_ORIGINS (comma separated).
const allowedOrigins = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(compression()); // gzip JSON — big win on slow mobile networks
app.use(
  cors({
    exposedHeaders: ['X-Total-Count'],
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      // Local development: with no list configured, any browser origin may call the API.
      if (allowedOrigins.length === 0 && process.env.NODE_ENV !== 'production') return callback(null, true);
      return callback(new Error('NOT_ALLOWED_BY_CORS'));
    },
  })
);

// Rate limiting — auth endpoints get headroom for OTP flows
// (fine-grained per-account OTP caps live in utils/otp.js)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please try again later.' },
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests. Please slow down.' },
});

// Liveness (process is up) and readiness (database connected) for the host's health checks
app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.get('/ready', (req, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({ status: ready ? 'ready' : 'not ready' });
});

// Basic route for testing
app.get('/', (req, res) => {
  res.send('MPS API is running...');
});

// Define Routes
app.use('/api/auth', authLimiter, require('./routes/authRoutes'));
app.use('/api/media', apiLimiter, require('./routes/mediaRoutes'));
app.use('/api/downloads', apiLimiter, require('./routes/downloadRoutes'));
app.use('/api/favorites', apiLimiter, require('./routes/favoriteRoutes'));
app.use('/api/events', apiLimiter, require('./routes/eventRoutes'));
app.use('/api/notices', apiLimiter, require('./routes/noticeRoutes'));
app.use('/api/faculty', apiLimiter, require('./routes/facultyRoutes'));
app.use('/api/gallery', apiLimiter, require('./routes/galleryRoutes'));
app.use('/api/banners', apiLimiter, require('./routes/bannerRoutes'));
app.use('/api/content', apiLimiter, require('./routes/contentRoutes'));
app.use('/api/settings', apiLimiter, require('./routes/settingsRoutes'));

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Central error handler
// eslint-disable-next-line no-unused-vars
app.use((error, req, res, next) => {
  if (error.message === 'NOT_ALLOWED_BY_CORS') {
    return res.status(403).json({ message: 'Origin not allowed' });
  }
  if (error.message === 'INVALID_FILE_TYPE') {
    return res.status(400).json({ message: 'Only images (jpg, jpeg, png, gif, webp) and PDF files are accepted.' });
  }
  if (error.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ message: 'File too large. Maximum size is 10MB.' });
  }
  console.error(`[${req.id}]`, error);
  res.status(500).json({ message: 'Internal server error', requestId: req.id });
});

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
server.requestTimeout = 130_000; // above the app's 120 s upload timeout

// Graceful shutdown: stop taking requests, let in-flight ones finish, then close the database
function shutdown(signal) {
  console.log(`${signal} received, shutting down`);
  const force = setTimeout(() => process.exit(1), 10_000);
  force.unref();
  server.close(() => mongoose.connection.close().finally(() => process.exit(0)));
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
