# Database Seeding Guide

## Overview
This guide explains how to seed your OptiLux CRM database with all necessary data including RBAC roles, admin users, team members, customers, and products.

## 🚀 Quick Start

### Option 1: Complete Seeding (Recommended)
Run all seeds in the correct order:
```bash
pnpm run db:seed:all
```

This will execute:
1. ✅ RBAC (Roles & Permissions)
2. ✅ Production Admin User
3. ✅ Default Settings
4. ✅ Bulk Users (Agents & Team Leaders)
5. ✅ Customers with Custom IDs
6. ✅ Products (optional)

### Option 2: Individual Seeds
Run specific seeds as needed:

```bash
# 1. Seed RBAC (Required first)
pnpm run seed:rbac

# 2. Create Admin User (Required)
pnpm run seed:admin

# 3. Create Settings (Optional but recommended)
pnpm run seed:settings

# 4. Create Bulk Users (Agents/Team Leaders)
pnpm run seed:users:bulk

# 5. Create Customers
pnpm run seed:customers

# 6. Create Products (Optional)
pnpm run seed:products
```

## 📋 What Gets Seeded

### 1. RBAC System
**Script:** `rbacSeed.ts`
- **Roles:** ADMIN, TEAM_LEADER, AGENT
- **Permissions:** 50+ granular permissions for CRM operations
- **Role Assignments:** Pre-configured permissions for each role

### 2. Admin User
**Script:** `productionAdminSeed.ts`
- Creates admin user from environment variables
- Auto-generates custom User ID: `OPT-000001`
- Assigns ADMIN role automatically

**Required Environment Variables:**
```env
ADMIN_EMAIL=admin@optilux.com
ADMIN_PASSWORD=YourSecurePassword123!
ADMIN_NAME=System Administrator
ADMIN_PHONE=+8801234567890
```

### 3. Bulk Users (Agents & Team Leaders)
**Script:** `seedUsersBulk.ts`
- Creates 30 users by default (configurable)
- Auto-generates custom User IDs: `OPT-000001`, `OPT-000002`, etc.
- 70% assigned AGENT role, 30% assigned ADMIN/TEAM_LEADER role
- Sequential phone numbers for testing

**Environment Variables:**
```env
USER_TARGET_COUNT=30           # Number of users to create
ALLOW_SEED_USERS_IN_PROD=false # Safety flag for production
```

### 4. Customers
**Script:** `seedCustomers.ts`
- Creates 90 customers by default (configurable)
- Auto-generates custom Customer IDs: `OPTC-000001`, `OPTC-000002`, etc.
- Realistic data: names, phones, DOB, profession, marital status
- Various customer levels: BRONZE_PENDING, SILVER, GOLD, PLATINUM
- Valid Bangladesh phone numbers

**Environment Variables:**
```env
CUSTOMER_COUNT=90                    # Number of customers to create
SEED_CUSTOMERS_RESET=false           # Delete existing customers before seeding
ALLOW_SEED_CUSTOMERS_IN_PROD=false   # Safety flag for production
```

### 5. Products (Optional)
**Script:** `seedProducts.ts`
- Sample products for order testing
- Product variants and pricing

### 6. Settings
**Script:** `seedSettings.ts`
- Default application settings
- System configuration

## 🆔 Custom ID System

### User IDs (OPT-XXXXXX)
- Format: `OPT-000001`, `OPT-000002`, etc.
- Auto-generated sequentially
- Unique across all users
- Searchable via: `GET /users/custom/OPT-000001`

### Customer IDs (OPTC-XXXXXX)
- Format: `OPTC-000001`, `OPTC-000002`, etc.
- Auto-generated sequentially
- Unique across all customers
- Searchable via: `GET /customers/custom/OPTC-000001`

**Important:** Custom IDs are included in all API responses (orders, commissions, allocations)

## 🔄 Workflow After Seeding

1. **Start the server:**
   ```bash
   pnpm run dev
   ```

2. **Login as admin:**
   ```bash
   POST /auth/login
   {
     "email": "admin@optilux.com",
     "password": "YourSecurePassword123!"
   }
   ```

3. **Create Teams:**
   ```bash
   POST /allocations/team
   {
     "teamName": "Sales Team Alpha",
     "leaderId": 2  # Use a TEAM_LEADER user ID
   }
   ```

4. **Assign Customers to Team (PENDING batch):**
   ```bash
   POST /allocations/team/1/assign-customers
   {
     "customerIds": [1, 2, 3, 4, 5]
   }
   ```

5. **Team Leader Accepts Batch:**
   ```bash
   GET /allocations/leader/pending  # View pending batches
   POST /allocations/leader/accept
   {
     "batchId": 1
   }
   ```

6. **Assign Customers to Agents:**
   ```bash
   POST /allocations/agent/assign
   {
     "agentId": 3,
     "customerIds": [1, 2, 3]
   }
   ```

## 🛡️ Safety Features

### Production Protection
All seed scripts include production environment checks:
- Must set `ALLOW_SEED_*_IN_PROD=true` to run in production
- Prevents accidental data overwrites
- Clear error messages

### Data Integrity
- Sequential custom ID generation prevents duplicates
- Foreign key constraints enforced
- Transaction support for atomic operations

## 📊 Seed Data Summary

After running all seeds, you'll have:
- ✅ 3 Roles (ADMIN, TEAM_LEADER, AGENT)
- ✅ 50+ Permissions
- ✅ 1 Admin User (from .env)
- ✅ 30 Users (Agents & Team Leaders)
- ✅ 90 Customers
- ✅ Products (optional)
- ✅ System Settings

**All users and customers will have unique custom IDs:**
- Users: `OPT-000001` through `OPT-000031`
- Customers: `OPTC-000001` through `OPTC-000090`

## 🔍 Verification

Check seeded data:
```bash
# Count users
GET /users

# Count customers
GET /customers

# View roles
GET /roles

# Check custom IDs
GET /users/custom/OPT-000001
GET /customers/custom/OPTC-000001
```

## 📝 Testing Credentials

After seeding, you can use these test accounts:

**Admin User:**
- Email: From `ADMIN_EMAIL` in .env
- Password: From `ADMIN_PASSWORD` in .env
- User ID: `OPT-000001`

**Test Users:**
- Email: `user1@example.com`, `user2@example.com`, etc.
- Password: `Password@123`
- User IDs: `OPT-000002`, `OPT-000003`, etc.

## 🐛 Troubleshooting

### Error: "RBAC roles not found"
**Solution:** Run RBAC seed first:
```bash
pnpm run seed:rbac
```

### Error: "Admin user already exists"
**Solution:** This is expected. The seed script skips if admin exists.

### Error: "Custom ID already exists"
**Solution:** The seed scripts automatically generate the next available ID. This shouldn't happen unless you're running concurrent seeds.

### Customers not appearing
**Solution:** Check if `SEED_CUSTOMERS_RESET=true` was used previously. Run seed again:
```bash
pnpm run seed:customers
```

## 🔄 Resetting Database

To completely reset and reseed:
```bash
# Reset database (WARNING: Deletes all data!)
pnpm prisma migrate reset --force

# This will:
# 1. Drop database
# 2. Recreate database
# 3. Run all migrations
# 4. Run prisma db seed (masterSeed.ts)
```

Or reset specific data:
```bash
# Reset only customers
SEED_CUSTOMERS_RESET=true pnpm run seed:customers
```

## 📚 Related Documentation

- [Allocation System](../../ALLOCATION_SYSTEM_SUMMARY.md)
- [API Endpoints](../../API_ENDPOINTS_COMPLETE.csv)
- [Migration Guide](../../MIGRATION_GUIDE_ALLOCATIONS.md)
- [RBAC Complete Guide](../../workflow/RBAC_COMPLETE.md)
- [Postman Collection](../../postmanCollection/README_ALLOCATIONS.md)

## 🎯 Next Steps

1. ✅ Run database seeds
2. ✅ Start the server
3. ✅ Import Postman collection
4. ✅ Test allocation workflow
5. ✅ Create orders with custom IDs
6. ✅ Generate commission reports

Your database is now ready for production use! 🚀
