
import RoleService from '../../../src/modules/role/role.service';
import { PrismaClient } from '../../../node_modules/@prisma/client/tenant';
import { cacheService } from '../../../src/services/cache.service';

// Mocks
jest.mock('../../../src/services/cache.service');

describe('RoleService', () => {
    let mockPrisma: any;

    beforeEach(() => {
        mockPrisma = {
            role: {
                findMany: jest.fn(),
                findUnique: jest.fn(),
                create: jest.fn(),
                delete: jest.fn(),
            },
            permission: {
                findMany: jest.fn(),
                findUnique: jest.fn(),
            },
            rolePermission: {
                create: jest.fn(),
                deleteMany: jest.fn(),
            },
            userRole: {
                count: jest.fn(),
            }
        } as unknown as PrismaClient;

        jest.clearAllMocks();
        (cacheService.get as jest.Mock).mockResolvedValue(null); // Default cache miss
        (cacheService.set as jest.Mock).mockResolvedValue(true);
        (cacheService.del as jest.Mock).mockResolvedValue(true);
    });

    describe('listRoles', () => {
        it('should return roles from DB if cache miss', async () => {
            const mockRoles = [{ id: 1, name: 'Admin' }];
            mockPrisma.role.findMany.mockResolvedValue(mockRoles);

            const result = await RoleService.listRoles(mockPrisma, 'tenant-1');

            expect(result).toEqual(mockRoles);
            expect(mockPrisma.role.findMany).toHaveBeenCalled();
            expect(cacheService.set).toHaveBeenCalled();
        });

        it('should return roles from cache if hit', async () => {
            const cachedRoles = [{ id: 1, name: 'Cached Admin' }];
            (cacheService.get as jest.Mock).mockResolvedValue(cachedRoles);

            const result = await RoleService.listRoles(mockPrisma, 'tenant-1');

            expect(result).toEqual(cachedRoles);
            expect(mockPrisma.role.findMany).not.toHaveBeenCalled();
        });
    });

    describe('createRole', () => {
        it('should create role and assign permissions', async () => {
            const roleData = { id: 1, name: 'New Role' };
            const permissions = ['perm.1', 'perm.2'];
            
            mockPrisma.role.create.mockResolvedValue(roleData);
            mockPrisma.permission.findUnique.mockResolvedValue({ id: 10, key: 'perm.1' });
            
            // Mock getRole to return the final object
            const mockRoleService = RoleService; 
            jest.spyOn(mockRoleService, 'getRole').mockResolvedValue(roleData as any);

            const result = await RoleService.createRole(mockPrisma, 'tenant-1', 'New Role', 'Desc', permissions);

            expect(mockPrisma.role.create).toHaveBeenCalled();
            expect(mockPrisma.permission.findUnique).toHaveBeenCalledTimes(2); // for each perm key
            expect(mockPrisma.rolePermission.create).toHaveBeenCalled();
            expect(cacheService.del).toHaveBeenCalled(); // Invalidate cache
        });
    });

    describe('deleteRole', () => {
        it('should delete role if no users assigned', async () => {
            mockPrisma.userRole.count.mockResolvedValue(0);
            mockPrisma.role.delete.mockResolvedValue({ id: 1 });

            await RoleService.deleteRole(mockPrisma, 'tenant-1', 1);

            expect(mockPrisma.rolePermission.deleteMany).toHaveBeenCalled();
            expect(mockPrisma.role.delete).toHaveBeenCalled();
        });

         it('should throw error if users are assigned', async () => {
            mockPrisma.userRole.count.mockResolvedValue(5);

            await expect(RoleService.deleteRole(mockPrisma, 'tenant-1', 1))
                .rejects.toThrow("Cannot delete role: 5 user(s) still have this role");
        });
    });
});
