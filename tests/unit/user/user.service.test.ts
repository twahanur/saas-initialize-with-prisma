
import { UserService } from '../../../src/modules/user/user.service';
import { PrismaClient } from '../../../node_modules/@prisma/client/tenant';
import bcrypt from 'bcryptjs';
import auditService from '../../../src/modules/audit/audit.service';

// Mocks
jest.mock('bcryptjs');
jest.mock('../../../src/modules/audit/audit.service');
jest.mock('../../../src/modules/user/user.validation', () => ({
    emailExistsValidation: jest.fn(),
    phoneExistsValidation: jest.fn(),
}));

import { emailExistsValidation, phoneExistsValidation } from '../../../src/modules/user/user.validation';

describe('UserService', () => {
    let userService: UserService;
    let mockPrisma: any;

    beforeEach(() => {
        userService = new UserService();
        
        mockPrisma = {
            user: {
                findFirst: jest.fn(),
                create: jest.fn(),
                update: jest.fn(),
                findUnique: jest.fn(),
                findMany: jest.fn(),
                count: jest.fn(),
                delete: jest.fn(),
            },
            role: {
                findUnique: jest.fn(),
            },
            userRole: {
                count: jest.fn(),
                deleteMany: jest.fn(),
            }
        } as unknown as PrismaClient;

        jest.clearAllMocks();
        (bcrypt.hash as jest.Mock).mockResolvedValue('hashedPassword');
        (emailExistsValidation as jest.Mock).mockResolvedValue(true);
        (phoneExistsValidation as jest.Mock).mockResolvedValue(true);
    });

    describe('createUser', () => {
        const userData = {
            name: 'New User',
            email: 'new@example.com',
            phone: '0987654321',
            password: 'password',
        };

        it('should create a user successfully', async () => {
             // Mock userId generation
             mockPrisma.user.findFirst.mockResolvedValue({ id: 100 }); // last user

             const expectedUser = { ...userData, id: 101, userId: 'OPT-000101', password: 'hashedPassword' };
             mockPrisma.user.create.mockResolvedValue(expectedUser);

             const result = await userService.createUser(mockPrisma, userData);

             expect(mockPrisma.user.create).toHaveBeenCalledWith(expect.objectContaining({
                 data: expect.objectContaining({
                     userId: 'OPT-000101',
                     name: userData.name,
                 })
             }));
             expect(result).toEqual(expectedUser);
        });

        it('should fail if email exists', async () => {
            (emailExistsValidation as jest.Mock).mockResolvedValue(false);
            
            await expect(userService.createUser(mockPrisma, userData))
                .rejects.toThrow("A user with this email address already exists");
        });
    });

    describe('getUsers', () => {
        it('should return paginated users', async () => {
            const mockUsers = [{ id: 1, name: 'User 1' }, { id: 2, name: 'User 2' }];
            mockPrisma.user.count.mockResolvedValue(2);
            mockPrisma.user.findMany.mockResolvedValue(mockUsers);

            const result = await userService.getUsers(mockPrisma, {}, { page: 1, limit: 10 });

            expect(result.users).toEqual(mockUsers);
            expect(result.pagination.total).toBe(2);
            expect(mockPrisma.user.findMany).toHaveBeenCalledWith(expect.objectContaining({
                skip: 0,
                take: 10
            }));
        });
    });

    describe('getUserById', () => {
        it('should return user if found', async () => {
            const mockUser = { id: 1, name: 'User 1' };
            mockPrisma.user.findUnique.mockResolvedValue(mockUser);

            const result = await userService.getUserById(mockPrisma, 1);
            expect(result).toEqual(mockUser);
        });

        it('should throw error if user not found', async () => {
            mockPrisma.user.findUnique.mockResolvedValue(null);

            await expect(userService.getUserById(mockPrisma, 999))
                .rejects.toThrow("User not found");
        });
    });

    describe('updateUser', () => {
        it('should update user successfully', async () => {
            const existingUser = { id: 1, email: 'old@example.com' };
            const updateData = { name: 'Updated Name', email: 'new@example.com' }; // Email changing

            mockPrisma.user.findUnique.mockResolvedValue(existingUser);
            (emailExistsValidation as jest.Mock).mockResolvedValue(true); 
            mockPrisma.user.update.mockResolvedValue({ ...existingUser, ...updateData });

            const result = await userService.updateUser(mockPrisma, 1, updateData);

            expect(mockPrisma.user.update).toHaveBeenCalledWith(expect.objectContaining({
                where: { id: 1 },
                data: expect.objectContaining({ name: 'Updated Name' })
            }));
            expect(result.name).toBe('Updated Name');
        });
    });

    describe('deleteUser', () => {
         it('should delete user successfully', async () => {
             const mockUser = { id: 1, userId: 'OPT-001', roles: [] };
             mockPrisma.user.findUnique.mockResolvedValue(mockUser);
             mockPrisma.user.delete.mockResolvedValue(mockUser);

             await userService.deleteUser(mockPrisma, 1);

             expect(mockPrisma.user.delete).toHaveBeenCalledWith({ where: { id: 1 } });
         });

         it('should prevent deleting admin users', async () => {
             const mockAdmin = { 
                 id: 1, 
                 roles: [{ role: { name: 'Admin' } }] 
             };
             mockPrisma.user.findUnique.mockResolvedValue(mockAdmin);

             await expect(userService.deleteUser(mockPrisma, 1))
                 .rejects.toThrow("Admin users cannot be deleted");
         });
    });
});
