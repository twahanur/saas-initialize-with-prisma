# Seed Files - Updated and Cleaned

## ✅ Active Seed Files

### Core Seeds

1. **masterSeed.ts** - Main seed for complete database setup
   - Creates organizations
   - Sets up RBAC (roles & permissions)
   - Creates users (Super Admin, Organization Admins, Leaders, Agents)
   - Creates customers, products, categories
   - Creates orders and allocations
   - Run with: `pnpm run seed` or `pnpm run seed:all`

2. **rbacSeed.ts** - RBAC system only (roles & permissions)
   - Creates all permissions
   - Creates all roles (Super Admin, Admin, Leader, Agent, Customer)
   - Assigns permissions to roles
   - Run with: `pnpm run seed:rbac`

### Feature-Specific Seeds

3. **seedAttendances.ts** - Attendance records
   - Creates attendance records for last 30 days
   - 90% attendance rate on weekdays, 10% on weekends
   - Run with: `pnpm run seed:attendances`

4. **seedOrderManagement.ts** - Orders and related data
   - Creates orders for existing customers
   - Run with: `pnpm run seed:orders`

5. **seedCouriers.ts** - Courier companies
   - Creates courier services (Pathao, Steady, Sundarban, etc.)
   - Run with: `pnpm run seed:couriers`

6. **seedAddresses.ts** - Customer addresses
   - Creates multiple addresses for customers
   - Run with: `pnpm run seed:addresses`

7. **seedPackages.ts** - Product packages
   - Creates product bundles/packages
   - Run with: `pnpm run seed:packages`

8. **seedNotifications.ts** - User notifications
   - Creates 5-15 notifications per user
   - Various notification types (orders, system updates, etc.)
   - Run with: `pnpm run seed:notifications`

9. **seedReminders.ts** - Customer reminders
   - Creates customer follow-up reminders for agents
   - Run with: `pnpm run seed:reminders`

10. **seedComplains.ts** - Customer complaints
    - Creates complaints with 3-8% rate
    - Run with: `pnpm run seed:complains`

11. **seedAuditLogs.ts** - Audit logs
    - Creates 50-150 audit log entries
    - Run with: `pnpm run seed:audit`

## 🗑️ Removed Files

- **masterSeedSaaS.ts** - Removed (didn't exist, was only in package.json)
- **seedSettings.ts** - Removed (didn't exist, was only in package.json)
- **productionSeedSaaS.ts.backup** - Removed (backup file)

## 📝 Updates Made

### All Seeds Updated With:
1. ✅ **Organization Context** - All seeds now respect organizationId
2. ✅ **Better Logging** - Added progress indicators and warnings
3. ✅ **Error Handling** - Improved error messages
4. ✅ **Data Consistency** - Users and customers from same organization

### Specific Updates:
- **seedComplains.ts**: Now filters users by organization when assigning agents
- **seedReminders.ts**: Matches users to customers from same organization
- **seedNotifications.ts**: Fetches organizationId for users
- **seedAttendances.ts**: Includes organizationId in user selection
- **seedAuditLogs.ts**: Added organizationId to audit log creation

## 🚀 Usage

### Seed Everything (Recommended for fresh database)
```bash
pnpm run seed
# or
pnpm run seed:all
```

### Seed Only RBAC (Roles & Permissions)
```bash
pnpm run seed:rbac
```

### Seed Specific Features
```bash
# Attendances
pnpm run seed:attendances

# Orders
pnpm run seed:orders

# Couriers
pnpm run seed:couriers

# Addresses
pnpm run seed:addresses

# Packages
pnpm run seed:packages

# Notifications
pnpm run seed:notifications

# Reminders
pnpm run seed:reminders

# Complaints
pnpm run seed:complains

# Audit Logs
pnpm run seed:audit
```

## 📊 Seed Data Volume

### Master Seed Creates:
- **Organizations**: 4 (Organization One, Two, Three, Four)
- **Users per Organization**: ~15-20
  - 1 Admin
  - 3 Leaders
  - 6 Agents per leader (2 per group)
- **Customers per Organization**: 800
- **Orders per Organization**: 200-500
- **Products**: Varies by organization plan

### Feature Seeds Add:
- **Attendances**: 30 days × number of users
- **Notifications**: 5-15 per user
- **Reminders**: 20-50 customer reminders
- **Complaints**: 3-8% of customers
- **Audit Logs**: 50-150 entries

## 🔧 Dependencies

All seeds require:
- `@prisma/client`
- `@faker-js/faker`
- `bcryptjs` (for masterSeed.ts)

## ⚠️ Important Notes

1. **Run in Order**: For fresh database, run `masterSeed.ts` first
2. **Idempotent**: Seeds check for existing data before creating
3. **Organization Scoped**: All data is properly scoped to organizations
4. **Development Only**: These seeds are for development/testing environments
5. **Production**: Use actual migration data for production

## 🛠️ Troubleshooting

### Issue: "No users found"
**Solution**: Run `pnpm run seed` first to create users

### Issue: "No customers found"
**Solution**: Run `pnpm run seed` first to create customers

### Issue: Duplicate key errors
**Solution**: Check if data already exists, seeds are idempotent but may fail on specific duplicates

### Issue: Organization context errors
**Solution**: Ensure users and customers have valid organizationId

## 📦 Package.json Scripts

```json
{
  "seed": "ts-node -r dotenv/config -P ./prisma/tsconfig.json prisma/seed/masterSeed.ts",
  "seed:rbac": "ts-node -r dotenv/config -P ./prisma/tsconfig.json prisma/seed/rbacSeed.ts",
  "seed:attendances": "ts-node -r dotenv/config -P ./prisma/tsconfig.json prisma/seed/seedAttendances.ts",
  "seed:orders": "ts-node -r dotenv/config -P ./prisma/tsconfig.json prisma/seed/seedOrderManagement.ts",
  "seed:couriers": "ts-node -r dotenv/config -P ./prisma/tsconfig.json prisma/seed/seedCouriers.ts",
  "seed:addresses": "ts-node -r dotenv/config -P ./prisma/tsconfig.json prisma/seed/seedAddresses.ts",
  "seed:packages": "ts-node -r dotenv/config -P ./prisma/tsconfig.json prisma/seed/seedPackages.ts",
  "seed:notifications": "ts-node -r dotenv/config -P ./prisma/tsconfig.json prisma/seed/seedNotifications.ts",
  "seed:reminders": "ts-node -r dotenv/config -P ./prisma/tsconfig.json prisma/seed/seedReminders.ts",
  "seed:complains": "ts-node -r dotenv/config -P ./prisma/tsconfig.json prisma/seed/seedComplains.ts",
  "seed:audit": "ts-node -r dotenv/config -P ./prisma/tsconfig.json prisma/seed/seedAuditLogs.ts"
}
```

## ✨ Recent Changes (January 2026)

- ✅ Removed unused seed file references from package.json
- ✅ Updated all seeds to support organization context
- ✅ Improved logging and error messages
- ✅ Added data consistency checks
- ✅ Cleaned up backup files
- ✅ Fixed emoji encoding issues
