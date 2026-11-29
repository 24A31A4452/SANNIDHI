import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import apiRoutes from './routes/apiRoutes';
import { initDb } from './config/db';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for frontend running on port 3000
app.use(
  cors({
    origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
    credentials: true,
  })
);

app.use(express.json());

// Ensure database is initialized before handling any route
let dbInitPromise: Promise<any> | null = null;
app.use(async (_req, _res, next) => {
  if (!dbInitPromise) {
    dbInitPromise = initDb();
  }
  try {
    await dbInitPromise;
    next();
  } catch (err) {
    next(err);
  }
});

// API Status & Health Check
app.get(['/api/health', '/health'], (_req, res) => {
  res.json({
    status: 'online',
    service: 'SANNIDHI Node.js + Express Backend',
    database: 'PostgreSQL Relational DB',
    timestamp: new Date().toISOString(),
  });
});

// Mount Centralized REST API Router on both /api and root (for serverless environments)
app.use('/api', apiRoutes);
app.use('/', apiRoutes);

// Global Error Handler
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Express Unhandled Error:', err);
  res.status(500).json({ error: err.message || 'Internal Server Error' });
});

// Boot Database & Express Server (Standalone mode)
async function startServer() {
  try {
    await initDb();
    app.listen(PORT, () => {
      console.log(`🚀 SANNIDHI REST API Server listening on http://localhost:${PORT}/api`);
      console.log(`📡 Health Check endpoint: http://localhost:${PORT}/api/health`);
    });
  } catch (err) {
    console.error('Failed to initialize server database:', err);
    process.exit(1);
  }
}

if (!process.env.VERCEL) {
  startServer();
}

export default app;
