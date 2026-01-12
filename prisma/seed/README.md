# Database Seeding Guide

## Overview
This project uses multiple seed scripts to populate the database with initial data for roles, permissions, and users.

---

## Seed Scripts

### 1. `seed:rbac` - Roles & Permissions Setup
**Purpose:** Creates all roles (ADMIN, AGENT) and permissions (users.create, products.view, etc.)

```bash
pnpm run seed:rbac
```

**What it creates:**
- ✅ 21 permissions across all modules (users, products, customers, images, addresses, roles)
- ✅ 2 default roles:
  - **ADMIN**: All permissions
  - **AGENT**: Limited permissions (view/create customers, products, etc.)

**When to run:**
- First time setup
- After adding new permissions to the codebase
- After database reset

**Safe to run multiple times:** ✅ Yes (uses upsert)

---

### 2. `seed:admin` - Production Admin User
**Purpose:** Creates a production admin user with credentials from `.env`

```bash
pnpm run seed:admin
```

**Required Environment Variables:**
```env
ADMIN_EMAIL=admin@yourcompany.com
ADMIN_PASSWORD=SecurePassword123!
ADMIN_NAME=System Administrator        # Optional, defaults to "System Administrator"
ADMIN_PHONE=+1234567890                # Optional
```

**What it creates:**
- ✅ 1 admin user with credentials from `.env`
- ✅ Assigns ADMIN role to the user

**When to run:**
- Production/staging deployments
- After database reset
- To create initial admin access

**Safe to run multiple times:** ✅ Yes (checks if user exists first)

---

### 3. `seed:user` - Development Test Users
**Purpose:** Creates test users for development (requires `NODE_ENV=development`)

```bash
pnpm run seed:user
```

**What it creates:**
- ✅ 1 admin user (admin@gmail.com / Password123)
- ✅ 1 agent user (agent@gmail.com / Password123)
- ✅ 4 random users with random roles

**When to run:**
- Local development only
- Testing role-based access control
- Populating dev database with test data

**⚠️ Warning:** This deletes all existing users! Only for development.

**Safe for production:** ❌ No (will fail if NODE_ENV !== 'development')

---

### 4. `seed:all` - Complete Setup (Master Seed)
**Purpose:** Runs all seeds in the correct order

```bash
pnpm run seed:all
```

**Order of execution:**
1. RBAC seed (roles & permissions)
2. Production admin seed (admin user from .env)

**What it does:**
- ✅ Sets up complete RBAC system
- ✅ Creates admin user
- ✅ Shows summary of database state
- ✅ Provides next steps

**When to run:**
- First time setup
- Fresh database initialization
- After `migrate:reset`

**Safe to run multiple times:** ✅ Yes

---

## Complete Setup Workflow

### First Time Setup (Fresh Database)

```bash
# 1. Make sure DATABASE_URL is set in .env
# 2. Run migrations to create tables
pnpm run migrate

# 3. Run master seed to set up everything
pnpm run seed:all
```

**Or use the shortcut:**
```bash
pnpm run db:setup
```

This runs: migrate + seed:all

---

### After Database Reset

```bash
# Reset database (⚠️ DESTRUCTIVE - deletes all data)
pnpm run migrate:reset

# Set up fresh data
pnpm run seed:all
```

---

### Production Deployment

```bash
# 1. Set environment variables
export ADMIN_EMAIL=admin@yourcompany.com
export ADMIN_PASSWORD=SecureAdminPassword123!
export ADMIN_NAME="System Administrator"

# 2. Run migrations
pnpm run migrate

# 3. Seed RBAC and admin
pnpm run seed:rbac
pnpm run seed:admin
```

---

## Development Workflow

### Adding New Permissions

1. **Edit `prisma/seed/rbacSeed.ts`:**
   ```typescript
   const permissionKeys = [
     // ... existing permissions
     'orders.create',
     'orders.view',
     'orders.update',
     'orders.delete',
   ];
   ```

2. **Run RBAC seed:**
   ```bash
   pnpm run seed:rbac
   ```

3. **Permissions are now available in:**
   - `GET /api/v1/roles/permissions` endpoint
   - Assignable to roles via API

---

### Creating Test Users for Development

```bash
# Make sure you have RBAC set up first
pnpm run seed:rbac

# Then create test users
pnpm run seed:user
```

**Test Credentials:**
- Admin: admin@gmail.com / Password123
- Agent: agent@gmail.com / Password123
- 4 random users: check console output for emails / Password123

---

## Seed File Locations

```
prisma/seed/
├── rbacSeed.ts              # Roles & permissions
├── productionAdminSeed.ts   # Production admin user
├── userSeed.ts              # Development test users
└── masterSeed.ts            # Runs all seeds in order
```

---

## Common Issues & Solutions

### Issue: "ADMIN role not found"
**Cause:** RBAC seed hasn't been run yet

**Solution:**
```bash
pnpm run seed:rbac
```

---

### Issue: "Cannot delete role: N user(s) still have this role"
**Cause:** Trying to delete a role that's assigned to users

**Solution:**
1. Remove role from all users first (via API)
2. Then delete the role

---

### Issue: "Admin user already exists"
**Cause:** Admin seed has already been run

**Solution:** This is normal behavior. The seed is idempotent.

To create a new admin with different credentials:
1. Update `.env` with new credentials
2. Delete existing admin user (or use different email)
3. Run `pnpm run seed:admin`

---

### Issue: "Seeding is only allowed in development environment"
**Cause:** Trying to run `seed:user` in production

**Solution:** Use `seed:admin` instead for production environments

---

## Database State Commands

### Check what's in the database:

```bash
# Open Prisma Studio
npx prisma studio
```

Or use SQL queries:

```sql
-- Check roles
SELECT * FROM "Role";

-- Check permissions
SELECT * FROM "Permission";

-- Check users and their roles
SELECT u.email, u.name, r.name as role 
FROM "User" u
LEFT JOIN "UserRole" ur ON u.id = ur."userId"
LEFT JOIN "Role" r ON ur."roleId" = r.id;

-- Check permissions per role
SELECT r.name as role, p.key as permission
FROM "Role" r
JOIN "RolePermission" rp ON r.id = rp."roleId"
JOIN "Permission" p ON rp."permissionId" = p.id
ORDER BY r.name, p.key;
```

---

## Best Practices

### ✅ DO:
- Run `seed:rbac` first before any other seeds
- Use `seed:admin` for production
- Use `seed:user` for local development only
- Keep `.env` secure (never commit it)
- Back up database before running destructive operations

### ❌ DON'T:
- Run `seed:user` in production (it deletes all users!)
- Commit `.env` file with real credentials
- Run `migrate:reset` on production database
- Delete ADMIN role if users are assigned to it

---

## Quick Reference

| Command | Purpose | Safe for Prod? | Destructive? |
|---------|---------|----------------|--------------|
| `seed:rbac` | Create roles & permissions | ✅ Yes | ❌ No |
| `seed:admin` | Create admin user | ✅ Yes | ❌ No |
| `seed:user` | Create test users | ❌ No | ✅ Yes |
| `seed:all` | Complete setup | ✅ Yes | ❌ No |
| `db:setup` | Migrate + seed all | ✅ Yes | ❌ No |
| `migrate:reset` | Reset database | ❌ No | ✅ YES! |

---

## Next Steps After Seeding

1. **Start the server:**
   ```bash
   pnpm run dev
   ```

2. **Login with admin credentials:**
   ```bash
   POST /api/v1/auth/login
   {
     "email": "admin@yourcompany.com",  # or admin@gmail.com for dev
     "password": "your_password"
   }
   ```

3. **Test role APIs:**
   - Open `test-requests/roles-complete.http`
   - Use REST Client extension in VS Code
   - Test creating roles, assigning permissions, etc.

4. **Create additional roles:**
   ```bash
   POST /api/v1/roles
   {
     "name": "MANAGER",
     "description": "Manager role",
     "permissions": ["customers.view", "customers.create", "products.view"]
   }
   ```

5. **Assign roles to users:**
   ```bash
   POST /api/v1/roles/{roleId}/assign
   {
     "userId": 10
   }
   ```

---

## Documentation Links

- **API Documentation:** [ROLE_API_DOCS.md](../ROLE_API_DOCS.md)
- **Permissions Reference:** [PERMISSIONS.md](../PERMISSIONS.md)
- **Test Requests:** [test-requests/roles-complete.http](../test-requests/roles-complete.http)

---

## Support

If you encounter issues:

1. Check this README for common issues
2. Verify `.env` has correct values
3. Check database connection in `.env`
4. Run `npx prisma studio` to inspect database
5. Check server logs for error details
