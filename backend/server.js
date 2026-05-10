// dotenv MUST be the very first thing — before any other require
// that might read process.env at module load time
require('dotenv').config();

// Force Google DNS — fixes MongoDB Atlas SRV lookup failures on some networks
const dns = require('node:dns/promises');
dns.setServers(['8.8.8.8', '1.1.1.1']);

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const connectDB = require('./config/db');
const { startReleaseAlertCron } = require('./jobs/releaseAlertCron');

connectDB();

const app = express();

// --- Security headers ---
app.use(helmet({ contentSecurityPolicy: false }));

// --- CORS — allow localhost in dev + Vercel URL in production ---
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:4173',
  process.env.CLIENT_URL,
].filter(Boolean);

app.use(cors({
  origin: (origin, cb) => {
    // Allow requests with no origin (curl, Render health checks, etc.)
    if (!origin) return cb(null, true);
    if (allowedOrigins.includes(origin)) return cb(null, true);
    cb(new Error(`CORS: origin ${origin} not allowed`));
  },
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// --- API Routes ---
app.use('/api/auth',          require('./routes/auth'));
app.use('/api/visitor/auth',  require('./routes/visitorAuth'));
app.use('/api/users',         require('./routes/users'));
app.use('/api/inmates',       require('./routes/inmates'));
app.use('/api/sentences',     require('./routes/sentences'));
app.use('/api/visitations',   require('./routes/visitations'));
app.use('/api/medical',       require('./routes/medical'));
app.use('/api/reports',       require('./routes/reports'));
app.use('/api/notifications', require('./routes/notifications'));

// --- Health check ---
app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// --- 404 ---
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found.` });
});

// --- Global error handler ---
app.use((err, _req, res, _next) => {
  console.error(err.stack);
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || 'Internal server error.',
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`OPIMS server running on port ${PORT} [${process.env.NODE_ENV}]`);
  startReleaseAlertCron();
});
