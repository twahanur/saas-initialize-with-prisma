"use strict";
// tests/setup.ts
// Global setup for Jest tests
jest.mock('../src/config/database', () => ({
    __esModule: true,
    default: {
        organization: {
            findUnique: jest.fn(),
            findMany: jest.fn(),
            create: jest.fn(),
            update: jest.fn(),
            count: jest.fn(),
            delete: jest.fn(),
        },
        subscriptionPlan: {
            findUnique: jest.fn(),
            findMany: jest.fn(),
        },
        paymentLog: {
            create: jest.fn(),
            findMany: jest.fn(),
            findUnique: jest.fn(),
            update: jest.fn(),
        },
        organizationInvitation: {
            findUnique: jest.fn(),
            create: jest.fn(),
            update: jest.fn(),
        },
        user: {
            create: jest.fn(),
            findFirst: jest.fn(),
            findUnique: jest.fn(),
            count: jest.fn(),
        },
        role: {
            create: jest.fn(),
            findUnique: jest.fn(),
        },
        userRole: {
            create: jest.fn(),
        },
        coupon: {
            findUnique: jest.fn(),
        },
        $transaction: jest.fn((callback) => callback({
            organization: {
                create: jest.fn(),
                update: jest.fn(),
            },
            role: { create: jest.fn() },
            user: { create: jest.fn() },
            userRole: { create: jest.fn() },
            paymentLog: { create: jest.fn(), update: jest.fn() },
            organizationInvitation: { update: jest.fn() },
        })),
    },
}));
