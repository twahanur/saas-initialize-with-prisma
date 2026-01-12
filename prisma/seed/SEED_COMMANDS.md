# Seed Commands Quick Reference

## 🚀 One Command to Seed Everything
```bash
pnpm run db:seed:all
# OR
pnpm prisma db seed
```

Both commands run `masterSeed.ts` which executes all seeds in the correct order.

---

## 📋 Individual Seed Commands

### 1. RBAC (Required First!)
```bash
pnpm run seed:rbac
```
**Creates:**
- 3 Roles: ADMIN, TEAM_LEADER, AGENT
- 50+ Permissions
- Role-Permission mappings

---

### 2. Admin User (Required)
```bash
pnpm run seed:admin
```
**Requires `.env` variables:**
```env
ADMIN_EMAIL=admin@optilux.com
ADMIN_PASSWORD=YourSecurePassword123!
ADMIN_NAME=System Administrator
ADMIN_PHONE=+8801234567890
```
**Creates:**
- 1 Admin user with custom ID: `OPT-000001`
- Assigns ADMIN role

---

### 3. Bulk Users (Agents & Team Leaders)
```bash
pnpm run seed:users:bulk
```
**Environment Variables:**
```env
USER_TARGET_COUNT=30              # Number of users to create (default: 30)
ALLOW_SEED_USERS_IN_PROD=false    # Safety flag
```
**Creates:**
- 30 users with custom IDs: `OPT-000001` to `OPT-000030`
- 70% AGENT role, 30% ADMIN/TEAM_LEADER role
- Default password: `Password@123`

---

### 4. Customers
```bash
pnpm run seed:customers
```
**Environment Variables:**
```env
CUSTOMER_COUNT=90                    # Number of customers (default: 90)
SEED_CUSTOMERS_RESET=false           # Delete existing before seed
ALLOW_SEED_CUSTOMERS_IN_PROD=false   # Safety flag
```
**Creates:**
- 90 customers with custom IDs: `OPTC-000001` to `OPTC-000090`
- Realistic data: names, phones, DOB, profession
- Various customer levels

---

### 5. Settings (Optional but Recommended)
```bash
pnpm run seed:settings
```
**Creates:**
- Default application settings

---

### 6. Products (Optional)
```bash
pnpm run seed:products
```
**Creates:**
- Sample products for testing orders

---

## 🔄 Reset and Reseed

### Complete Database Reset
```bash
pnpm prisma migrate reset --force
```
This will:
1. Drop the database
2. Recreate it
3. Run all migrations
4. Automatically run `pnpm prisma db seed` (masterSeed.ts)

---

### Reset Only Customers
```bash
SEED_CUSTOMERS_RESET=true pnpm run seed:customers
```

---

## ✅ Verification

After seeding, verify your data:

```bash
# Start the server
pnpm run dev

# Test API endpoints
GET http://localhost:5000/users
GET http://localhost:5000/customers
GET http://localhost:5000/roles

# Search by custom ID
GET http://localhost:5000/users/custom/OPT-000001
GET http://localhost:5000/customers/custom/OPTC-000001
```

---

## 📊 Expected Results

After running `pnpm run db:seed:all`, you should have:

| Entity | Count | Custom ID Range |
|--------|-------|----------------|
| Roles | 3 | - |
| Permissions | 50+ | - |
| Users | 31 | OPT-000001 to OPT-000031 |
| Customers | 90 | OPTC-000001 to OPTC-000090 |
| Settings | 1+ | - |

---

## 🔐 Test Credentials

**Admin User:**
- Email: From `ADMIN_EMAIL` in `.env`
- Password: From `ADMIN_PASSWORD` in `.env`
- Custom ID: `OPT-000001`

**Test Users:**
- Email: `user1@example.com`, `user2@example.com`, etc.
- Password: `Password@123`
- Custom IDs: `OPT-000002`, `OPT-000003`, etc.

---

## 🐛 Troubleshooting

| Error | Solution |
|-------|----------|
| "RBAC roles not found" | Run `pnpm run seed:rbac` first |
| "Admin user already exists" | This is normal - seed script skips if exists |
| Missing `.env` variables | Add `ADMIN_EMAIL` and `ADMIN_PASSWORD` |
| TypeScript errors | Run `pnpm prisma generate` |

---

## 📚 Full Documentation

See [SEED_GUIDE.md](./SEED_GUIDE.md) for complete documentation.

---

## 🎯 Recommended Workflow

```bash
# 1. Setup environment
cp .env.example .env
# Edit .env with your ADMIN_EMAIL and ADMIN_PASSWORD

# 2. Run migrations
pnpm prisma migrate dev

# 3. Seed everything
pnpm run db:seed:all

# 4. Start server
pnpm run dev

# 5. Test login
# POST http://localhost:5000/auth/login
# Body: { "email": "admin@optilux.com", "password": "YourPassword" }
```

Your database is ready! 🚀
