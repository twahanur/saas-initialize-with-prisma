
import prisma from "../../config/database";
import { AppError } from "../../errors/AppError";
import * as bcrypt from "bcryptjs";
import { landlordRoleService } from "../role/landlord-role.service";

export class LandlordUserService {
    /**
     * Create a new landlord user (admin/staff)
     * organizationId is strictly NULL
     */
    async createLandlordUser(data: {
        name: string;
        email: string;
        password?: string;
        phone?: string;
        roleId: number;
    }) {
        // Validate email uniqueness
        const existingUser = await prisma.user.findUnique({
            where: { email: data.email },
        });

        if (existingUser) {
            throw AppError.conflict("User with this email already exists");
        }

        // Validate role
        const role = await landlordRoleService.getRole(data.roleId);
        if (role.organizationId !== null) {
             throw AppError.badRequest("Cannot assign organization specific role to landlord user");
        }

        const password = data.password || Math.random().toString(36).slice(-8);
        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = await prisma.$transaction(async (tx) => {
            const user = await tx.user.create({
                data: {
                    name: data.name,
                    email: data.email,
                    password: hashedPassword,
                    phone: data.phone,
                    is_active: true,
                    email_verified: true,
                    organizationId: null, // Critical: Landlord user
                },
            });

            await tx.userRole.create({
                data: {
                    userId: user.id,
                    roleId: data.roleId,
                },
            });

            return user;
        });

        const { password: _, ...userWithoutPassword } = newUser;
        return {
            ...userWithoutPassword,
            tempPassword: !data.password ? password : undefined
        };
    }

    /**
     * List all landlord users
     */
    async listLandlordUsers(search?: string) {
        const where: any = {
            organizationId: null
        };
        
        if (search) {
             where.OR = [
                 { name: { contains: search, mode: 'insensitive' } },
                 { email: { contains: search, mode: 'insensitive' } },
             ];
        }

        const users = await prisma.user.findMany({
            where,
            include: {
                roles: {
                    include: {
                        role: true
                    }
                }
            },
            orderBy: { created_at: 'desc' }
        });

        return users.map(u => {
            const { password, ...safeUser } = u;
            return safeUser;
        });
    }
}

export const landlordUserService = new LandlordUserService();
