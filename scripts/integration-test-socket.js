"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const client_1 = require("@prisma/client");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const axios_1 = __importDefault(require("axios"));
const socket_io_client_1 = require("socket.io-client");
const prisma = new client_1.PrismaClient();
function main() {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            s; // Find a leader who has team members by scanning a small set
            const members = yield prisma.teamMember.findMany({ select: { leaderId: true, agentId: true }, take: 200 });
            const leaderRow = members.find((m) => m.leaderId !== null && m.leaderId !== undefined);
            if (!leaderRow) {
                console.error('No team leader found in DB. Cannot run integration test.');
                process.exit(1);
            }
            const leaderId = leaderRow.leaderId;
            console.log('Found leaderId:', leaderId);
            // Find an agent assigned to that leader
            const agentRow = yield prisma.teamMember.findFirst({ where: { leaderId }, select: { agentId: true } });
            if (!agentRow) {
                console.error('No agent found for leader:', leaderId);
                process.exit(1);
            }
            const agentId = agentRow.agentId;
            console.log('Found agentId:', agentId);
            // Create tokens
            const jwtSecret = process.env.JWT_SECRET;
            if (!jwtSecret)
                throw new Error('JWT_SECRET not set');
            const leaderToken = jsonwebtoken_1.default.sign({ userId: leaderId }, jwtSecret, { expiresIn: '1h' });
            const agentToken = jsonwebtoken_1.default.sign({ userId: agentId }, jwtSecret, { expiresIn: '1h' });
            // Connect leader socket
            const socket = (0, socket_io_client_1.io)('http://localhost:5000', { auth: { token: leaderToken }, transports: ['websocket'] });
            socket.on('connect', () => {
                console.log('Leader socket connected, id=', socket.id);
            });
            socket.on('connect_error', (err) => {
                console.error('Socket connect_error:', err.message || err);
            });
            socket.on('report:team:update', (payload) => {
                console.log('Received team delta:', payload);
            });
            socket.on('report:team:refresh', (report) => {
                console.log('Received team refresh (authoritative):', typeof report === 'object' ? JSON.stringify(report).slice(0, 400) + '...' : report);
            });
            // Wait a moment for socket to join rooms
            yield new Promise((r) => setTimeout(r, 1000));
            // Find a customer and product or package for the agent
            const customer = yield prisma.customer.findFirst({ where: {}, select: { id: true } });
            if (!customer) {
                console.error('No customer found in DB');
                process.exit(1);
            }
            const customerId = customer.id;
            // Prefer product
            const product = yield prisma.product.findFirst({ where: { stock: { gt: 0 } }, select: { id: true } });
            const pkg = yield prisma.package.findFirst({ where: { is_active: true }, select: { id: true } });
            const orderBody = { addressId: 1, customerId };
            if (product)
                orderBody.productId = product.id;
            else if (pkg)
                orderBody.packageId = pkg.id;
            else {
                console.error('No available product or package found');
                process.exit(1);
            }
            // Make API call as agent to create order
            console.log('Creating order as agent...');
            const res = yield axios_1.default.post('http://localhost:5000/api/v1/orders', orderBody, { headers: { Authorization: `Bearer ${agentToken}` } });
            console.log('Order API response status:', res.status);
            // Wait some seconds to receive events
            yield new Promise((r) => setTimeout(r, 5000));
            socket.close();
            console.log('Test complete');
            process.exit(0);
        }
        catch (err) {
            console.error('Integration test error:', err.message || err);
            process.exit(1);
        }
    });
}
main();
