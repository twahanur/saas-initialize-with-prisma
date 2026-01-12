import { PrismaClient } from '../../node_modules/@prisma/client/landlord';
import { Server } from 'http';
import { logger, logInfo, logError, logWarn } from './logger';
import { TenantConnectionManager } from '../providers/DatabaseProvider';

export class GracefulShutdown {
  private server: Server;
  private prisma: PrismaClient;
  private connections: { [key: string]: any } = {};
  private isShuttingDown = false;

  constructor(server: Server, prisma: PrismaClient) {
    this.server = server;
    this.prisma = prisma;
    this.setupConnectionTracking();
  }

  private setupConnectionTracking() {
    // Track all connections
    this.server.on('connection', (conn) => {
      const key = `${conn.remoteAddress}:${conn.remotePort}`;
      this.connections[key] = conn;
      conn.on('close', () => {
        delete this.connections[key];
      });
    });
  }

  public async shutdown(signal: string) {
    if (this.isShuttingDown) return;
    this.isShuttingDown = true;

    logWarn('Graceful shutdown initiated', { signal });

    try {
      // Stop accepting new connections
      this.server.close(async () => {
        logInfo('HTTP server closed');
      });

      // Close all existing connections
      const connectionCount = Object.keys(this.connections).length;
      Object.values(this.connections).forEach((conn: any) => {
        conn.destroy();
      });
      
      if (connectionCount > 0) {
        logInfo('Active connections closed', { connectionCount });
      }

      // Close database connection
      await this.prisma.$disconnect();
      
      // Close all tenant connections
      const tenantManager = TenantConnectionManager.getInstance();
      await tenantManager.disconnectAll();
      
      logInfo('Database connections closed');

      // Allow some time for cleanup
      await new Promise(resolve => setTimeout(resolve, 1000));

      logInfo('Graceful shutdown completed successfully');
      process.exit(0);
    } catch (error) {
      logError(error as Error, { context: 'graceful-shutdown' });
      process.exit(1);
    }
  }

  public setupShutdownHandlers() {
    // Handle process signals
    process.on('SIGTERM', () => this.shutdown('SIGTERM'));
    process.on('SIGINT', () => this.shutdown('SIGINT'));

    // Handle uncaught exceptions and unhandled rejections
    process.on('uncaughtException', (error) => {
      logError(error, { context: 'uncaught-exception' });
      this.shutdown('uncaughtException');
    });

    process.on('unhandledRejection', (reason, promise) => {
      logError(new Error(String(reason)), { 
        context: 'unhandled-rejection',
        promise: String(promise),
        reason: String(reason)
      });
      this.shutdown('unhandledRejection');
    });
  }
}
