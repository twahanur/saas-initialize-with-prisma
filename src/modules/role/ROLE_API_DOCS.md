# Role & Permission Management API Documentation

## Overview
Complete API for managing dynamic roles and permissions. Frontend can fetch available permissions and create/assign roles dynamically without code changes.

---

## Table of Contents
1. [Permission APIs](#permission-apis) - For Frontend to Display Available Permissions
2. [Role Management APIs](#role-management-apis) - Create, Update, Delete Roles
3. [User-Role Assignment APIs](#user-role-assignment-apis) - Assign/Remove Roles from Users
4. [Frontend Integration Guide](#frontend-integration-guide)
5. [Permission Naming Convention](#permission-naming-convention)

---

## Permission APIs
*These endpoints help frontend display available permissions when creating/editing roles*

### 1. Get All Available Permissions (Flat List)
```http
GET /api/v1/roles/permissions
Authorization: Bearer {token}
```

**Response:**
```json
{
  "success": true,
  "message": "Permissions retrieved successfully",
  "data": [
    { "id": 1, "key": "users.create", "name": "users.create" },
    { "id": 2, "key": "users.view", "name": "users.view" },
    { "id": 3, "key": "users.update", "name": "users.update" },
    { "id": 4, "key": "users.delete", "name": "users.delete" },
    { "id": 5, "key": "products.create", "name": "products.create" },
    // ... all permissions
  ]
}
```

**Use Case:** Frontend can show this as a flat checklist when creating a role.

---

### 2. Get Permissions Grouped by Resource
```http
GET /api/v1/roles/permissions/grouped
Authorization: Bearer {token}
```

**Response:**
```json
{
  "success": true,
  "message": "Grouped permissions retrieved successfully",
  "data": {
    "users": [
      { "id": 1, "key": "users.create", "name": "users.create" },
      { "id": 2, "key": "users.view", "name": "users.view" },
      { "id": 3, "key": "users.update", "name": "users.update" },
      { "id": 4, "key": "users.delete", "name": "users.delete" }
    ],
    "products": [
      { "id": 5, "key": "products.create", "name": "products.create" },
      { "id": 6, "key": "products.view", "name": "products.view" },
      { "id": 7, "key": "products.update", "name": "products.update" },
      { "id": 8, "key": "products.delete", "name": "products.delete" }
    ],
    "customers": [
      { "id": 9, "key": "customers.create", "name": "customers.create" },
      { "id": 10, "key": "customers.view", "name": "customers.view" },
      { "id": 11, "key": "customers.update", "name": "customers.update" },
      { "id": 12, "key": "customers.delete", "name": "customers.delete" }
    ],
    "images": [
      { "id": 13, "key": "images.upload", "name": "images.upload" },
      { "id": 14, "key": "images.delete", "name": "images.delete" },
      { "id": 15, "key": "images.optimize", "name": "images.optimize" }
    ],
    "addresses": [
      { "id": 16, "key": "addresses.create", "name": "addresses.create" },
      { "id": 17, "key": "addresses.view", "name": "addresses.view" },
      { "id": 18, "key": "addresses.update", "name": "addresses.update" },
      { "id": 19, "key": "addresses.delete", "name": "addresses.delete" }
    ],
    "roles": [
      { "id": 20, "key": "roles.manage", "name": "roles.manage" }
    ]
  }
}
```

**Use Case:** Frontend can show permissions organized by module/resource (e.g., accordion or tabs).

---

## Role Management APIs

### 3. List All Roles
```http
GET /api/v1/roles
Authorization: Bearer {token}
```

**Response:**
```json
{
  "success": true,
  "message": "Roles retrieved successfully",
  "data": [
    {
      "id": 1,
      "name": "ADMIN",
      "description": "Administrator with full access",
      "permissions": [
        {
          "roleId": 1,
          "permissionId": 1,
          "permission": {
            "id": 1,
            "key": "users.create",
            "name": "users.create"
          }
        },
        // ... all permissions
      ],
      "users": [
        {
          "userId": 1,
          "roleId": 1,
          "user": {
            "id": 1,
            "name": "Admin User",
            "email": "admin@example.com"
          }
        }
      ]
    },
    {
      "id": 2,
      "name": "AGENT",
      "description": "Agent role",
      "permissions": [...],
      "users": [...]
    }
  ]
}
```

---

### 4. Get Single Role by ID
```http
GET /api/v1/roles/{roleId}
Authorization: Bearer {token}
```

**Response:** Same structure as single role in list above.

---

### 5. Create New Role
```http
POST /api/v1/roles
Authorization: Bearer {token}
Content-Type: application/json
```

**Request Body:**
```json
{
  "name": "MANAGER",
  "description": "Manager role with customer and product access",
  "permissions": [
    "customers.view",
    "customers.create",
    "customers.update",
    "products.view",
    "products.create",
    "products.update"
  ]
}
```

**Required Fields:**
- `name` (string) - Role name (e.g., "MANAGER", "SALES")
- `description` (string) - Role description

**Optional Fields:**
- `permissions` (array of strings) - Permission keys to assign to the role

**Response:**
```json
{
  "success": true,
  "message": "Role created successfully",
  "data": {
    "id": 3,
    "name": "MANAGER",
    "description": "Manager role with customer and product access",
    "permissions": [...]
  }
}
```

---

### 6. Update Role Permissions
```http
PATCH /api/v1/roles/{roleId}/permissions
Authorization: Bearer {token}
Content-Type: application/json
```

**Request Body:**
```json
{
  "permissions": [
    "customers.view",
    "customers.create",
    "products.view"
  ]
}
```

**Note:** This **replaces** all existing permissions with the new list.

**Response:**
```json
{
  "success": true,
  "message": "Role permissions updated successfully",
  "data": {
    "id": 3,
    "name": "MANAGER",
    "permissions": [
      // Updated permissions list
    ]
  }
}
```

---

### 7. Delete Role
```http
DELETE /api/v1/roles/{roleId}
Authorization: Bearer {token}
```

**Requirements:**
- Role must have **zero users** assigned to it
- If users are assigned, you'll get an error

**Success Response:**
```json
{
  "success": true,
  "message": "Role deleted successfully"
}
```

**Error Response (if users are assigned):**
```json
{
  "success": false,
  "message": "Cannot delete role: 3 user(s) still have this role"
}
```

---

## User-Role Assignment APIs

### 8. Assign Role to User
```http
POST /api/v1/roles/{roleId}/assign
Authorization: Bearer {token}
Content-Type: application/json
```

**Request Body:**
```json
{
  "userId": 10
}
```

**Required Fields:**
- `userId` (number) - ID of the user to assign the role to

**Response:**
```json
{
  "success": true,
  "message": "Role assigned to user successfully"
}
```

**Note:** User can have multiple roles. This endpoint is idempotent (calling it twice won't create duplicates).

---

### 9. Remove Role from User
```http
POST /api/v1/roles/{roleId}/remove
Authorization: Bearer {token}
Content-Type: application/json
```

**Request Body:**
```json
{
  "userId": 10
}
```

**Required Fields:**
- `userId` (number) - ID of the user to remove the role from

**Response:**
```json
{
  "success": true,
  "message": "Role removed from user successfully"
}
```

**Error Response (if user doesn't have the role):**
```json
{
  "success": false,
  "message": "User does not have this role"
}
```

---

### 10. Get User's Roles
```http
GET /api/v1/roles/users/{userId}
Authorization: Bearer {token}
```

**Response:**
```json
{
  "success": true,
  "message": "User roles retrieved successfully",
  "data": [
    {
      "userId": 10,
      "roleId": 2,
      "role": {
        "id": 2,
        "name": "AGENT",
        "description": "Agent role",
        "permissions": [
          {
            "roleId": 2,
            "permissionId": 6,
            "permission": {
              "id": 6,
              "key": "products.view",
              "name": "products.view"
            }
          },
          // ... all permissions for this role
        ]
      }
    },
    {
      "userId": 10,
      "roleId": 3,
      "role": {
        "id": 3,
        "name": "MANAGER",
        "description": "Manager role",
        "permissions": [...]
      }
    }
  ]
}
```

---

## Frontend Integration Guide

### 1. Role Creation/Edit Form

```javascript
// Step 1: Fetch available permissions
const response = await fetch('/api/v1/roles/permissions/grouped', {
  headers: { 'Authorization': `Bearer ${token}` }
});
const { data: permissionsGrouped } = await response.json();

// Step 2: Display permissions by module
Object.keys(permissionsGrouped).forEach(module => {
  console.log(`Module: ${module}`);
  permissionsGrouped[module].forEach(perm => {
    console.log(`  - ${perm.key}`);
    // Render checkbox: <input type="checkbox" value={perm.key} />
  });
});

// Step 3: Create role with selected permissions
const selectedPermissions = ['customers.view', 'customers.create', 'products.view'];
const createResponse = await fetch('/api/v1/roles', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    name: 'SALES',
    description: 'Orders team role',
    permissions: selectedPermissions
  })
});
```

### 2. User Role Assignment Component

```javascript
// Step 1: Get all roles
const rolesResponse = await fetch('/api/v1/roles', {
  headers: { 'Authorization': `Bearer ${token}` }
});
const { data: roles } = await rolesResponse.json();

// Step 2: Display roles as options
roles.forEach(role => {
  // Render: <option value={role.id}>{role.name}</option>
});

// Step 3: Assign selected role to user
const assignResponse = await fetch(`/api/v1/roles/${selectedRoleId}/assign`, {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({ userId: targetUserId })
});
```

### 3. Display User's Current Roles

```javascript
// Fetch user's roles
const response = await fetch(`/api/v1/roles/users/${userId}`, {
  headers: { 'Authorization': `Bearer ${token}` }
});
const { data: userRoles } = await response.json();

// Display roles
userRoles.forEach(userRole => {
  console.log(`Role: ${userRole.role.name}`);
  console.log('Permissions:');
  userRole.role.permissions.forEach(rp => {
    console.log(`  - ${rp.permission.key}`);
  });
});
```

---

## Permission Naming Convention

Permissions follow the pattern: `{resource}.{action}`

### Available Permissions (as of now):

#### Users Module
- `users.create` - Create new users
- `users.view` - View user list and details
- `users.update` - Update user information
- `users.delete` - Delete users

#### Products Module
- `products.create` - Create new products
- `products.view` - View product list and details
- `products.update` - Update product information
- `products.delete` - Delete products

#### Customers Module
- `customers.create` - Create new customers
- `customers.view` - View customer list and details
- `customers.update` - Update customer information
- `customers.delete` - Delete customers (if endpoint exists)

#### Images Module
- `images.upload` - Upload images (avatars, product images)
- `images.delete` - Delete images
- `images.optimize` - Get optimized image URLs

#### Addresses Module
- `addresses.create` - Create addresses
- `addresses.view` - View addresses
- `addresses.update` - Update addresses
- `addresses.delete` - Delete addresses

#### Roles Module
- `roles.manage` - Manage roles and permissions (admin only)

---

## Adding New Permissions

When you add new features/modules to your application:

### 1. Update RBAC Seed File
Edit `prisma/seed/rbacSeed.ts`:

```typescript
const permissionKeys = [
  // ... existing permissions
  'orders.create',
  'orders.view',
  'orders.update',
  'orders.delete',
];
```

### 2. Run RBAC Seed
```bash
pnpm run seed:rbac
```

### 3. Use in Routes
```typescript
import { requirePermission } from '../../middlewares/permissionMiddleware';

router.post('/orders', 
  authMiddleware,
  requirePermission('orders.create'),
  orderController.create
);
```

### 4. Frontend Will Automatically See Them
The permissions APIs will automatically return the new permissions, and admins can assign them to roles.

---

## Common Use Cases

### Use Case 1: Create a "Read-Only" Role
```json
POST /api/v1/roles
{
  "name": "VIEWER",
  "description": "Read-only access to all modules",
  "permissions": [
    "users.view",
    "products.view",
    "customers.view"
  ]
}
```

### Use Case 2: Create a "Orders Team" Role
```json
POST /api/v1/roles
{
  "name": "SALES",
  "description": "Orders team with customer management",
  "permissions": [
    "customers.view",
    "customers.create",
    "customers.update",
    "products.view"
  ]
}
```

### Use Case 3: Promote User to Manager
```javascript
// 1. Create MANAGER role (if not exists)
// 2. Assign to user
POST /api/v1/roles/3/assign
{ "userId": 15 }
```

### Use Case 4: Remove User's Role
```javascript
// Remove AGENT role from user
POST /api/v1/roles/2/remove
{ "userId": 15 }
```

---

## Error Responses

All endpoints return consistent error format:

```json
{
  "success": false,
  "message": "Error message here"
}
```

### Common Errors:
- `400 Bad Request` - Invalid input (missing fields, wrong format)
- `401 Unauthorized` - No token or invalid token
- `403 Forbidden` - User doesn't have admin permissions
- `404 Not Found` - Role or user not found
- `500 Internal Server Error` - Server error

---

## Security Notes

1. **All role management endpoints require admin access** (except permission listing)
2. **Permission listing** (`/roles/permissions`) is available to all authenticated users so frontend can display available permissions
3. **Users can have multiple roles** - their permissions are the union of all assigned roles
4. **Permissions are checked at request time** - changes to role permissions take effect immediately
5. **Cannot delete roles with users** - prevents accidental permission loss

---

## Testing

See `test-requests/roles-complete.http` for comprehensive API testing examples.

Quick test workflow:
1. Login as admin
2. Get available permissions (`GET /roles/permissions/grouped`)
3. Create a new role with selected permissions
4. Assign role to a user
5. Verify user can access permitted endpoints
6. Verify user gets 403 for forbidden endpoints
