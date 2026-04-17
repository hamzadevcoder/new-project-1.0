import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import facebookRoutes from './facebook.routes.js';
import authRoutes from './auth.routes.js';
import { connectToDatabase } from './db.js';

// Load env vars
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

const app  = express();
const PORT = process.env.PORT || 3000;
const isProd = process.env.NODE_ENV === 'production';

/* ── CORS ── */
const allowedOrigins = [
  process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  'http://localhost:3000',
];

app.use(cors({
  origin: (origin, cb) => {
    // Allow server-to-server requests (no origin) and any allowed origin
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
    cb(new Error(`CORS blocked: ${origin}`));
  },
  credentials: true,
}));

app.use(express.json());
app.use(cookieParser());

/* ── API routes ── */
app.use('/api/auth',     authRoutes);
app.use('/api/facebook', facebookRoutes);

app.get('/api/health', (_req, res) =>
  res.json({ status: 'ok', message: 'Backend is running', env: isProd ? 'production' : 'development' })
);

/* ── Serve React frontend (production only) ── */
if (isProd) {
  const distPath = path.join(__dirname, '..', 'dist');
  app.use(express.static(distPath));

  // All non-API routes → serve index.html (React Router handles them)
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

/* ── Start server ── */
const startServer = async () => {
  try {
    // Only connect to MongoDB if DATABASE_URL is provided
    if (process.env.DATABASE_URL) {
      await connectToDatabase();
    } else {
      console.warn('No DATABASE_URL set — skipping MongoDB connection (auth uses localStorage).');
    }

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT} [${isProd ? 'production' : 'development'}]`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
