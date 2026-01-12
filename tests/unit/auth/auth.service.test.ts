
import { AuthService } from '../../../src/modules/auth/auth.service';
import { PrismaClient as TenantPrismaClient } from '../../../node_modules/@prisma/client/tenant';
import { PrismaClient as LandlordPrismaClient } from '../../../node_modules/@prisma/client/landlord';
import { TenantConnectionManager } from '../../../src/providers/DatabaseProvider';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { EmailService } from '../../../src/services/emailService';

// Mocks
jest.mock('bcryptjs');
jest.mock('jsonwebtoken');
jest.mock('crypto');
jest.mock('../../../src/services/emailService');
jest.mock('../../../src/providers/DatabaseProvider');
jest.mock('../../../src/modules/user/user.validation', () => ({
    emailExistsValidation: jest.fn(),
    phoneExistsValidation: jest.fn(),
}));

// Import mocked validation
import { emailExistsValidation, phoneExistsValidation } from '../../../src/modules/user/user.validation';

describe('AuthService', () => {
    let authService: AuthService;
    let mockTenantPrisma: any;
    let mockLandlordPrisma: any;
    let mockEmailService: any;

    beforeEach(() => {
        authService = new AuthService();
        
        // Setup Prisma Mocks
        mockTenantPrisma = {
            user: {
                findFirst: jest.fn(),
                create: jest.fn(),
                update: jest.fn(),
                findUnique: jest.fn(),
            },
            refreshToken: {
                create: jest.fn(),
                findUnique: jest.fn(),
                update: jest.fn(),
                updateMany: jest.fn(),
            },
            $transaction: jest.fn((arg) => {
                if (Array.isArray(arg)) {
                    return Promise.resolve(arg);
                }
                return arg(mockTenantPrisma);
            }),
        } as unknown as TenantPrismaClient;

        mockLandlordPrisma = {
            user: {
                findFirst: jest.fn(),
            },
        } as unknown as LandlordPrismaClient;

        mockEmailService = new EmailService();
        (EmailService as jest.Mock).mockImplementation(() => mockEmailService);
        mockEmailService.sendEmailVerificationEmail = jest.fn();
        mockEmailService.sendPasswordResetEmail = jest.fn();

        // Setup Common Mocks
        (bcrypt.hash as jest.Mock).mockResolvedValue('hashedPassword');
        (bcrypt.compare as jest.Mock).mockResolvedValue(true);
        (jwt.sign as jest.Mock).mockReturnValue('mockToken');
        (crypto.randomBytes as jest.Mock).mockReturnValue({
            toString: () => 'randomString',
        });
        
        // Mock TenantConnectionManager
        (TenantConnectionManager.getInstance as jest.Mock).mockReturnValue({
            getTenantClient: jest.fn().mockResolvedValue(mockTenantPrisma),
        });

        jest.clearAllMocks();
    });

    describe('signup', () => {
        const signupData = {
            name: 'Test User',
            email: 'test@example.com',
            phone: '1234567890',
            password: 'password123',
        };

        it('should create a new user successfully', async () => {
            (emailExistsValidation as jest.Mock).mockResolvedValue(true); // true means DOES NOT exist based on logic? Wait, let's check code.
            // Code says: const emailExists = await emailExistsValidation(prisma, data.email); if (!emailExists) throw Error...
            // It seems emailExistsValidation returns false if email exists? Or returns true if valid (unique)? 
            // Re-reading code: if (!emailExists) throw new Error("A user with this email address already exists");
            // So emailExistsValidation likely returns TRUE if it's SAFE to create (i.e., email does NOT exist).
            (emailExistsValidation as jest.Mock).mockResolvedValue(true);
            (phoneExistsValidation as jest.Mock).mockResolvedValue(true);

            mockTenantPrisma.user.findFirst.mockResolvedValue(null); // For userId generation
            
            const expectedUser = {
                id: 1,
                userId: 'OPT-000001',
                email: signupData.email,
                name: signupData.name,
                created_at: new Date(),
            };
            mockTenantPrisma.user.create.mockResolvedValue(expectedUser);

            const result = await authService.signup(mockTenantPrisma, signupData);

            expect(mockTenantPrisma.user.create).toHaveBeenCalled();
            expect(result).toEqual(expectedUser);
            // expect(mockEmailService.sendEmailVerificationEmail).toHaveBeenCalled(); // This is mocked inside the class, might need different approach or spy
        });

        it('should throw error if email already exists', async () => {
            (emailExistsValidation as jest.Mock).mockResolvedValue(false);

            await expect(authService.signup(mockTenantPrisma, signupData))
                .rejects.toThrow("A user with this email address already exists");
        });
    });

    describe('login', () => {
        const loginCredentials = {
            email: 'test@example.com',
            password: 'password123',
        };

        it('should return tokens for valid credentials', async () => {
            const mockLandlordUser = {
                email: 'test@example.com',
                password: 'hashedPassword',
                organization: {
                    slug: 'tenant-slug',
                    isActive: true,
                    isSuspended: false,
                },
            };
            mockLandlordPrisma.user.findFirst.mockResolvedValue(mockLandlordUser);

            const mockTenantUser = {
                id: 1,
                status: 'ACTIVE',
                email_verified: true,
                is_approved: true,
            };
            mockTenantPrisma.user.findFirst.mockResolvedValue(mockTenantUser);
            
            // Mock getUserProfile
            const mockProfile = { id: 1, name: 'Test User' };
            mockTenantPrisma.user.findUnique.mockResolvedValue(mockProfile);

            const result = await authService.login(mockLandlordPrisma, loginCredentials.email, loginCredentials.password);

            expect(result).toHaveProperty('accessToken');
            expect(result).toHaveProperty('refreshToken');
            expect(result).toHaveProperty('userData');
            expect(mockTenantPrisma.refreshToken.create).toHaveBeenCalled();
        });

        it('should return null if user not found in landlord db', async () => {
            mockLandlordPrisma.user.findFirst.mockResolvedValue(null);
            
            const result = await authService.login(mockLandlordPrisma, loginCredentials.email, loginCredentials.password);
            
            expect(result).toBeNull();
        });

         it('should throw error if organization is suspended', async () => {
            const mockLandlordUser = {
                email: 'test@example.com',
                password: 'hashedPassword',
                organization: {
                    slug: 'tenant-slug',
                    isActive: true,
                    isSuspended: true,
                },
            };
            mockLandlordPrisma.user.findFirst.mockResolvedValue(mockLandlordUser);

            await expect(authService.login(mockLandlordPrisma, loginCredentials.email, loginCredentials.password))
                .rejects.toThrow("Your organization has been suspended");
        });
    });

    describe('refreshAccessToken', () => {
         it('should return new tokens if refresh token is valid', async () => {
             const mockTokenDoc = {
                 id: 1,
                 token: 'validRefreshToken',
                 expires_at: new Date(Date.now() + 10000),
                 is_revoked: false,
                 user: { id: 1 }
             };
             mockTenantPrisma.refreshToken.findUnique.mockResolvedValue(mockTokenDoc);

             const result = await authService.refreshAccessToken(mockTenantPrisma, 'validRefreshToken');

             expect(result).toHaveProperty('accessToken');
             expect(result).toHaveProperty('refreshToken');
             expect(mockTenantPrisma.refreshToken.update).toHaveBeenCalledWith(
                 expect.objectContaining({ data: { is_revoked: true } })
             );
         });

         it('should return null if refresh token is expired', async () => {
            const mockTokenDoc = {
                id: 1,
                token: 'expiredToken',
                expires_at: new Date(Date.now() - 10000),
                is_revoked: false,
                user: { id: 1 }
            };
            mockTenantPrisma.refreshToken.findUnique.mockResolvedValue(mockTokenDoc);

            const result = await authService.refreshAccessToken(mockTenantPrisma, 'expiredToken');

            expect(result).toBeNull();
         });
    });
});
