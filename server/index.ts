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

// API Status & Health Check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'online',
    service: 'SANNIDHI  Node.js + Express Backend',
    database: 'PostgreSQL Relational DB',
    timestamp: new Date().toISOString(),
  });
});

// Mount Centralized REST API Router
app.use('/api', apiRoutes);

// Global Error Handler
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Express Unhandled Error:', err);
  res.status(500).json({ error: err.message || 'Internal Server Error' });
});

// Boot Database & Express Server
async function startServer() {
  try {
    await initDb();
    app.listen(PORT, () => {
      console.log(`🚀 SANNIDHI  REST API Server listening on http://localhost:${PORT}/api`);
      console.log(`📡 Health Check endpoint: http://localhost:${PORT}/api/health`);
    });
  } catch (err) {
    console.error('Failed to initialize server database:', err);
    process.exit(1);
  }
}

startServer();
