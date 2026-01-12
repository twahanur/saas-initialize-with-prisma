import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';
import axios from 'axios';
import { io } from 'socket.io-client';

const prisma = new PrismaClient();

async function main() {
  try {
s    // Find a leader who has team members by scanning a small set
    const members = await prisma.teamMember.findMany({ select: { leaderId: true, agentId: true }, take: 200 });
    const leaderRow = members.find((m) => m.leaderId !== null && m.leaderId !== undefined);
    if (!leaderRow) {
      console.error('No team leader found in DB. Cannot run integration test.');
      process.exit(1);
    }
    const leaderId = leaderRow.leaderId as number;
    console.log('Found leaderId:', leaderId);

    // Find an agent assigned to that leader
    const agentRow = await prisma.teamMember.findFirst({ where: { leaderId }, select: { agentId: true } });
    if (!agentRow) {
      console.error('No agent found for leader:', leaderId);
      process.exit(1);
    }
    const agentId = agentRow.agentId as number;
    console.log('Found agentId:', agentId);

    // Create tokens
    const jwtSecret = process.env.JWT_SECRET as string;
    if (!jwtSecret) throw new Error('JWT_SECRET not set');

    const leaderToken = jwt.sign({ userId: leaderId }, jwtSecret, { expiresIn: '1h' });
    const agentToken = jwt.sign({ userId: agentId }, jwtSecret, { expiresIn: '1h' });

    // Connect leader socket
    const socket = io('http://localhost:5000', { auth: { token: leaderToken }, transports: ['websocket'] });

    socket.on('connect', () => {
      console.log('Leader socket connected, id=', socket.id);
    });

    socket.on('connect_error', (err: any) => {
      console.error('Socket connect_error:', err.message || err);
    });

    socket.on('report:team:update', (payload: any) => {
      console.log('Received team delta:', payload);
    });

    socket.on('report:team:refresh', (report: any) => {
      console.log('Received team refresh (authoritative):', typeof report === 'object' ? JSON.stringify(report).slice(0,400) + '...' : report);
    });

    // Wait a moment for socket to join rooms
    await new Promise((r) => setTimeout(r, 1000));

    // Find a customer and product or package for the agent
    const customer = await prisma.customer.findFirst({ where: {}, select: { id: true } });
    if (!customer) {
      console.error('No customer found in DB');
      process.exit(1);
    }
    const customerId = customer.id;

    // Prefer product
    const product = await prisma.product.findFirst({ where: { stock: { gt: 0 } }, select: { id: true } });
    const pkg = await prisma.package.findFirst({ where: { is_active: true }, select: { id: true } });
    const orderBody: any = { addressId: 1, customerId };
    if (product) orderBody.productId = product.id;
    else if (pkg) orderBody.packageId = pkg.id;
    else {
      console.error('No available product or package found');
      process.exit(1);
    }

    // Make API call as agent to create order
    console.log('Creating order as agent...');
    const res = await axios.post('http://localhost:5000/api/v1/orders', orderBody, { headers: { Authorization: `Bearer ${agentToken}` } });
    console.log('Order API response status:', res.status);

    // Wait some seconds to receive events
    await new Promise((r) => setTimeout(r, 5000));

    socket.close();
    console.log('Test complete');
    process.exit(0);
  } catch (err: any) {
    console.error('Integration test error:', err.message || err);
    process.exit(1);
  }
}

main();
