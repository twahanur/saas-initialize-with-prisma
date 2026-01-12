import { Router, Request, Response } from 'express';
import { PrismaClient } from '../../node_modules/@prisma/client/landlord';
import os from 'os';

const router = Router();
const prisma = new PrismaClient();

router.get('/health', async (req: Request, res: Response) => {
  let dbStatus = 'unknown';
  
  try {
    // Check database connection
    await prisma.$queryRaw`SELECT 1`;
    dbStatus = 'connected';
  } catch (error) {
    dbStatus = 'disconnected';
  }

  // System information
  const systemInfo = {
    uptime: Math.floor(process.uptime()),
    memory: {
      total: Math.floor(os.totalmem() / 1024 / 1024),
      free: Math.floor(os.freemem() / 1024 / 1024),
      used: Math.floor((os.totalmem() - os.freemem()) / 1024 / 1024)
    },
    cpuLoad: os.loadavg(),
    timestamp: new Date().toISOString()
  };

  res.status(200).json({
    status: 'ok',
    version: process.env.npm_package_version || '1.0.0',
    database: {
      status: dbStatus,
    },
    system: systemInfo
  });
});

// Liveness probe - quick check
router.get('/health/live', (req: Request, res: Response) => {
  res.status(200).json({ status: 'ok' });
});

// Readiness probe - includes dependencies
router.get('/health/ready', async (req: Request, res: Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({ status: 'ok', database: 'connected' });
  } catch (error) {
    res.status(503).json({ status: 'error', database: 'disconnected' });
  }
});

export default router;
