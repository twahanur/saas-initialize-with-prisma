# Dynamic Role-Based Access Control (RBAC) System

## Overview
This project implements a fully dynamic permission-based access control system. Every endpoint is protected by specific permissions, and roles can be created/modified dynamically through the database without code changes.

## How It Works

### 1. Authentication Flow
1. User logs in via `/api/v1/auth/login`
2. JWT token is issued containing user ID
3. On subsequent requests, `authMiddleware` validates the token and hydrates `req.user` with:
   - User basic info (id, email, name)
   - All assigned role names
   - All permissions (flattened from all roles)

### 2. Permission Checking
Every protected route uses `requirePermission('permission.key')` middleware:
- First checks if permission exists in hydrated `req.user.permissions` (fast)
- Falls back to database query if not hydrated
- Returns 403 if user lacks the required permission

### 3. Role Management
Roles are managed dynamically via `/api/v1/roles` endpoints:
- Create new roles with custom permissions
- Assign roles to users
- Remove roles from users
- List all roles and their permissions

## Available Permissions

### User Management
- `users.create` - Create new users
- `users.view` - View user list and details
- `users.update` - Update user information
- `users.delete` - Delete users

### Product Management
- `products.create` - Create new products
- `products.view` - View product list and details
- `products.update` - Update product information, status, stock
- `products.delete` - Delete products

### Customer Management
- `customers.create` - Create new customers
- `customers.view` - View customer list and details
- `customers.update` - Update customer information
- `customers.delete` - Delete customers

### Image Management
- `images.upload` - Upload user avatars and product images
- `images.delete` - Delete images
- `images.optimize` - Get optimized image URLs

### Address Management
- `addresses.create` - Create addresses
- `addresses.view` - View addresses
- `addresses.update` - Update addresses
- `addresses.delete` - Delete addresses

### Role Management
- `roles.manage` - Manage roles and permissions (admin only)

## Default Roles

### ADMIN Role
Has **all permissions** including:
- Full user management
- Full product management
- Full customer management
- Full image management
- Full address management
- Role management

### AGENT Role
Limited permissions for daily operations:
- `products.view`, `products.create`
- `customers.view`, `customers.create`, `customers.update`
- `images.upload`, `images.optimize`
- `addresses.view`, `addresses.create`, `addresses.update`

## API Endpoints by Permission

### Products (`/api/v1/products`)
| Method | Endpoint | Permission Required |
|--------|----------|-------------------|
| POST | `/` | `products.create` |
| GET | `/` | `products.view` |
| GET | `/:id` | `products.view` |
| PUT | `/:id` | `products.update` |
| DELETE | `/:id` | `products.delete` |
| PATCH | `/:id/status` | `products.update` |
| PATCH | `/:id/stock-status` | `products.update` |
| PATCH | `/:id/toggle-active` | `products.update` |

### Customers (`/api/v1/customers`)
| Method | Endpoint | Permission Required |
|--------|----------|-------------------|
| POST | `/` | `customers.create` |
| GET | `/` | `customers.view` |
| GET | `/:id` | `customers.view` |
| PATCH | `/:id` | `customers.update` |

### Users (`/api/v1/users`)
| Method | Endpoint | Permission Required |
|--------|----------|-------------------|
| POST | `/` | `users.create` |
| GET | `/` | `users.view` |
| GET | `/:id` | `users.view` |
| PUT | `/:id` | `users.update` |
| DELETE | `/:id` | `users.delete` |

### Images (`/api/v1/images`)
| Method | Endpoint | Permission Required |
|--------|----------|-------------------|
| POST | `/users/:userId/avatar` | `images.upload` |
| DELETE | `/users/:userId/avatar` | `images.delete` |
| POST | `/products/:productId/image` | `images.upload` |
| DELETE | `/products/:productId/image` | `images.delete` |
| GET | `/optimize` | `images.optimize` |

### Addresses (`/api/v1/addresses`)
| Method | Endpoint | Permission Required |
|--------|----------|-------------------|
| POST | `/` | `addresses.create` |
| GET | `/` | `addresses.view` |
| GET | `/:id` | `addresses.view` |
| PUT | `/:id` | `addresses.update` |
| DELETE | `/:id` | `addresses.delete` |

### Roles (`/api/v1/roles`)
| Method | Endpoint | Permission Required |
|--------|----------|-------------------|
| GET | `/permissions` | Authenticated user (any) |
| GET | `/permissions/grouped` | Authenticated user (any) |
| GET | `/` | `roles.manage` (admin) |
| GET | `/:roleId` | `roles.manage` (admin) |
| POST | `/` | `roles.manage` (admin) |
| PATCH | `/:roleId/permissions` | `roles.manage` (admin) |
| DELETE | `/:roleId` | `roles.manage` (admin) |
| POST | `/:roleId/assign` | `roles.manage` (admin) |
| POST | `/:roleId/remove` | `roles.manage` (admin) |
| GET | `/users/:userId` | `roles.manage` (admin) |

## Creating Custom Roles

### Example: Create a "SALES" Role
```http
POST /api/v1/roles
Authorization: Bearer {{admin_token}}
Content-Type: application/json

{
  "name": "SALES",
  "description": "Orders team with customer access",
  "permissions": [
    "customers.view",
    "customers.create",
    "products.view"
  ]
}
```

### Example: Create a "MANAGER" Role
```http
POST /api/v1/roles
Authorization: Bearer {{admin_token}}
Content-Type: application/json

{
  "name": "MANAGER",
  "description": "Manager with full customer and product access",
  "permissions": [
    "customers.view",
    "customers.create",
    "customers.update",
    "products.view",
    "products.create",
    "products.update",
    "users.view"
  ]
}
```

## Assigning Roles to Users

```http
POST /api/v1/roles/{roleId}/assign
Authorization: Bearer {{admin_token}}
Content-Type: application/json

{
  "userId": "user-uuid-here"
}
```

## Testing Permissions

Use the test files in `test-requests/`:
- `roles.http` - Role management tests
- Other `.http` files for testing individual modules

### Example Test Flow
1. Login as admin to get token
2. Create a new role with specific permissions
3. Assign role to a test user
4. Login as test user
5. Try accessing endpoints:
   - ✅ Should succeed for permitted endpoints
   - ❌ Should return 403 for forbidden endpoints

## Adding New Permissions

1. **Update RBAC Seed** (`prisma/seed/rbacSeed.ts`):
   ```typescript
   const permissionKeys = [
     // ... existing permissions
     'newmodule.create',
     'newmodule.view',
     'newmodule.update',
     'newmodule.delete',
   ];
   ```

2. **Run RBAC Seed**:
   ```bash
   pnpm run seed:rbac
   ```

3. **Use in Routes**:
   ```typescript
   router.post('/', 
     authMiddleware,
     requirePermission('newmodule.create'),
     controller.create
   );
   ```

## Security Best Practices

1. **Always use `authMiddleware` first** to ensure user is authenticated
2. **Always follow with `requirePermission`** to check specific access
3. **Never bypass permission checks** for "convenience"
4. **Log permission denials** for security auditing
5. **Use least privilege principle** - give users minimum permissions needed
6. **Regularly audit role permissions** to ensure they're still appropriate
7. **Test permission boundaries** for all roles

## Troubleshooting

### User can't access endpoint (403 Forbidden)
1. Check user's assigned roles: Query `UserRole` table
2. Check role's permissions: Query `RolePermission` table
3. Verify permission key matches exactly (case-sensitive)
4. Ensure RBAC seed has run successfully

### Permission check always fails
1. Verify `authMiddleware` runs before `requirePermission`
2. Check if permissions are being hydrated in `req.user`
3. Add console.log in middleware to debug
4. Verify permission exists in database

### New permission not working
1. Run `pnpm run seed:rbac` to sync permissions
2. Restart server to refresh Prisma Client
3. Verify permission key spelling matches seed

## Migration from Legacy Roles

The system maintains backward compatibility with legacy enum-based roles:
- Legacy `role` field (enum) still exists as `LegacyRole`
- Middlewares check both legacy role and new dynamic roles
- Gradually migrate by assigning dynamic roles that match legacy permissions
- Eventually remove legacy role field in future migration

## Database Schema

```
User ←→ UserRole ←→ Role ←→ RolePermission ←→ Permission

- User: Contains user info + legacy role enum
- UserRole: Many-to-many join (user can have multiple roles)
- Role: Role definitions (ADMIN, AGENT, SALES, etc.)
- RolePermission: Many-to-many join (role can have multiple permissions)
- Permission: Permission definitions (unique key + name)
```

## Future Enhancements

1. **Permission Caching**: Use Redis to cache user permissions for better performance
2. **Resource-Level Permissions**: Add support for "own resource" vs "all resources"
3. **Permission Groups**: Group related permissions for easier management
4. **Audit Logging**: Log all permission checks for compliance
5. **Role Templates**: Predefined role templates for common use cases
6. **Time-Based Permissions**: Roles/permissions that expire after certain time
7. **Conditional Permissions**: Permissions that depend on business logic
