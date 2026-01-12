
import { landlordRoleService, LandlordRoleService } from '../../../src/modules/role/landlord-role.service';
import prisma from '../../../src/config/database';
import { AppError } from '../../../src/errors/AppError';

// Mock the global prisma client
jest.mock('../../../src/config/database', () => ({
  role: {
    findFirst: jest.fn(),
    findUnique: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  permission: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
  },
  rolePermission: {
    createMany: jest.fn(),
    deleteMany: jest.fn(),
  },
  $transaction: jest.fn((callback) => callback(prisma)),
}));

describe('LandlordRoleService', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('createRole', () => {
        it('should create a new landlord role successfully', async () => {
            const roleData = { name: 'Manager', description: 'Desc' };
            const permissionKeys = ['perm1', 'perm2'];
            
            // Mock no existing role
            (prisma.role.findFirst as jest.Mock).mockResolvedValue(null);
            
            // Mock transaction methods
            (prisma.role.create as jest.Mock).mockResolvedValue({ id: 1, ...roleData });
            (prisma.permission.findMany as jest.Mock).mockResolvedValue([
                { id: 10, key: 'perm1' },
                { id: 11, key: 'perm2' }
            ]);

            // Spy on getRole to avoid complex mocking of its include
            jest.spyOn(landlordRoleService, 'getRole').mockResolvedValue({ id: 1, ...roleData } as any);

            const result = await landlordRoleService.createRole('Manager', 'Desc', permissionKeys);

            expect(prisma.role.findFirst).toHaveBeenCalledWith({
                where: { name: 'Manager', organizationId: null }
            });
            expect(prisma.role.create).toHaveBeenCalled();
            expect(prisma.rolePermission.createMany).toHaveBeenCalled();
            expect(result).toBeDefined();
        });

        it('should throw conflict if role already exists', async () => {
            (prisma.role.findFirst as jest.Mock).mockResolvedValue({ id: 1, name: 'Manager' });
            
            await expect(landlordRoleService.createRole('Manager', 'Desc'))
                .rejects.toThrow(AppError);
        });

        it('should throw error if permissions invalid', async () => {
            (prisma.role.findFirst as jest.Mock).mockResolvedValue(null);
            (prisma.role.create as jest.Mock).mockResolvedValue({ id: 1, name: 'Manager' });
            // Return only 1 permission found
            (prisma.permission.findMany as jest.Mock).mockResolvedValue([{ id: 10, key: 'perm1' }]);

            await expect(landlordRoleService.createRole('Manager', 'Desc', ['perm1', 'perm2']))
                .rejects.toThrow("Permissions not found: perm2");
        });
    });

    describe('listRoles', () => {
        it('should list all landlord roles', async () => {
            const mockRoles = [{ id: 1, name: 'Manager' }];
            (prisma.role.findMany as jest.Mock).mockResolvedValue(mockRoles);

            const result = await landlordRoleService.listRoles();

            expect(prisma.role.findMany).toHaveBeenCalledWith(expect.objectContaining({
                where: { organizationId: null }
            }));
            expect(result).toEqual(mockRoles);
        });

        it('should filter roles by search', async () => {
            await landlordRoleService.listRoles('Manage');
            expect(prisma.role.findMany).toHaveBeenCalledWith(expect.objectContaining({
                where: { 
                    organizationId: null,
                    name: { contains: 'Manage', mode: 'insensitive' }
                }
            }));
        });
    });

    describe('updateRole', () => {
        it('should update role details', async () => {
            (prisma.role.findUnique as jest.Mock).mockResolvedValue({ id: 1, name: 'Old' });
            (prisma.role.update as jest.Mock).mockResolvedValue({ id: 1, name: 'New' });

            const result = await landlordRoleService.updateRole(1, 'New', 'Desc');

            expect(prisma.role.update).toHaveBeenCalled();
            expect(result.name).toBe('New');
        });

        it('should throw not found if role does not exist', async () => {
             (prisma.role.findUnique as jest.Mock).mockResolvedValue(null);
             await expect(landlordRoleService.updateRole(99, 'New'))
                .rejects.toThrow(AppError);
        });
    });

    describe('deleteRole', () => {
        it('should delete role if unused', async () => {
            (prisma.role.findUnique as jest.Mock).mockResolvedValue({ 
                id: 1, 
                isSystemRole: false,
                _count: { users: 0 } 
            });

            await landlordRoleService.deleteRole(1);

            expect(prisma.role.delete).toHaveBeenCalledWith({ where: { id: 1 } });
        });

        it('should prevent deleting system roles', async () => {
             (prisma.role.findUnique as jest.Mock).mockResolvedValue({ 
                id: 1, 
                isSystemRole: true,
                _count: { users: 0 } 
            });

            await expect(landlordRoleService.deleteRole(1))
                .rejects.toThrow("Cannot delete system role");
        });

        it('should prevent deleting roles with assigned users', async () => {
             (prisma.role.findUnique as jest.Mock).mockResolvedValue({ 
                id: 1, 
                isSystemRole: false,
                _count: { users: 5 } 
            });

            await expect(landlordRoleService.deleteRole(1))
                .rejects.toThrow("Cannot delete role assigned to users");
        });
    });

    describe('setPermissions', () => {
        it('should update role permissions', async () => {
            (prisma.role.findUnique as jest.Mock).mockResolvedValue({ id: 1 });
            (prisma.permission.findMany as jest.Mock).mockResolvedValue([
                { id: 10, key: 'p1' }
            ]);

            // Mock transaction result
            (prisma.role.findUnique as jest.Mock).mockReturnValueOnce({ id: 1, permissions: [] }); // transaction return

            await landlordRoleService.setPermissions(1, ['p1']);

            expect(prisma.rolePermission.deleteMany).toHaveBeenCalled();
            expect(prisma.rolePermission.createMany).toHaveBeenCalled();
        });
    });
});
