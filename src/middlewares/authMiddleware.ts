import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import prisma from "../config/database";

// Hydrate authenticated user and attach permissions/roles to req.user
export const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const token = req.cookies.accessToken;
  if (!token) {
    return res
      .status(401)
      .json({ message: "Authentication failed: No token provided" });
  }

  try {
    const decodedToken: any = jwt.verify(
      token,
      process.env.JWT_SECRET as string,
    );

    // Include role relations and permissions so middlewares can check them without extra queries
    const user = await prisma.user.findUnique({
      where: { id: decodedToken.userId },
      include: {
        roles: {
          include: {
            role: {
              include: {
                permissions: {
                  include: { permission: true },
                },
              },
            },
          },
        },
      },
    });

    if (!user) {
      return res
        .status(401)
        .json({ message: "Authentication failed: Invalid token" });
    }

    // Build flattened permission keys and role names
    const roleNames = (user.roles || [])
      .map((r: any) => r.role?.name)
      .filter(Boolean) as string[];
    const permissionKeys: string[] = [];
    (user.roles || []).forEach((ur: any) => {
      const perms = ur?.role?.permissions || [];
      perms.forEach((rp: any) => {
        if (rp?.permission?.key) permissionKeys.push(rp.permission.key);
      });
    });

    (req as any).user = {
      id: user.id, // Keep numeric ID for internal database operations
      userId: user.userId, // Custom string ID for display/reference
      email: user.email,
      name: user.name,
      roles: roleNames,
      permissions: Array.from(new Set(permissionKeys)),
    };

    next();
  } catch (error: any) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        message: "Authentication failed: Token expired",
        code: "TOKEN_EXPIRED",
      });
    }
    return res
      .status(401)
      .json({ message: "Authentication failed: Invalid token" });
  }
};

// Removed authenticateJWT function - all authentication is now cookie-based via authMiddleware

// Simple role-based middlewares kept for backward compatibility. They check legacy enum and new dynamic roles.
export const adminMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const user = (req as any).user;
  if (!user)
    return res
      .status(403)
      .json({ message: "Authorization failed: Admin access required" });

  if (
    user.roles &&
    (user.roles.includes("Admin") || user.roles.includes("Owner"))
  )
    return next();
  return res
    .status(403)
    .json({ message: "Authorization failed: Admin access required" });
};

export const agentMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const user = (req as any).user;
  if (!user)
    return res
      .status(403)
      .json({ message: "Authorization failed: agent access required" });
  if (user.roles && user.roles.includes("Agent")) return next();
  return res
    .status(403)
    .json({ message: "Authorization failed: agent access required" });
};

export const AuthorityMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const user = (req as any).user;
  if (!user)
    return res
      .status(403)
      .json({ message: "Authorization failed: Authority access required" });
  if (
    user.roles &&
    (user.roles.includes("Agent") ||
      user.roles.includes("Admin") ||
      user.roles.includes("Owner") ||
      user.roles.includes("Team Leader"))
  )
    return next();
  return res
    .status(403)
    .json({ message: "Authorization failed: Authority access required" });
};
