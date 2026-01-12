# ✅ SaaS Startup Cleanup Status

## Completed ✅

- [x] Removed all Postman collections (`.postman_collection.json`)
- [x] Removed test environments (`environments/`, `postmanCollection/`, `requests/`)
- [x] Removed script files (`*.sh`)
- [x] Removed SQL scripts (`add_indexes.sql`)
- [x] Removed CSV files and utilities
- [x] Removed verification/test scripts (`verify-*.ts`, `integration-test-socket.*`, `test-notification.js`)
- [x] Removed project documentation (`project.md`)
- [x] Removed test folders (`tests/`, `uploads/`)
- [x] Removed tenant-specific business schemas from Prisma
- [x] Removed business-specific job files (`packageExpiry.job.ts`, `csvImport.job.ts`)

---

## Remaining TODO ⏳

### 1. Remove Business-Specific Modules from `src/modules/`

These modules are NOT needed for a generic SaaS:

```bash
cd "d:\prisma setup with role based access"

# Option A: One by one (safer)
rm -rf src/modules/address
rm -rf src/modules/attendance  
rm -rf src/modules/category
rm -rf src/modules/commission
rm -rf src/modules/complain
rm -rf src/modules/contact
rm -rf src/modules/courier_service
rm -rf src/modules/csvUpload
rm -rf src/modules/customer
rm -rf src/modules/images
rm -rf src/modules/order
rm -rf src/modules/package
rm -rf src/modules/pathao_courier
rm -rf src/modules/product
rm -rf src/modules/reminder
rm -rf src/modules/report
rm -rf src/modules/subcategory

# Option B: All at once (if using bash/git bash)
rm -rf src/modules/{address,attendance,category,commission,complain,contact,courier_service,csvUpload,customer,images,order,package,pathao_courier,product,reminder,report,subcategory}
```

### 2. Update `src/index.ts`

Remove all route imports related to deleted modules:

**Lines to remove from `src/index.ts`:**
```typescript
// REMOVE these imports:
import addressRoutes from "./modules/address/address.routes";
import attendanceRoutes from "./modules/attendance/attendance.routes";
import categoryRoutes from "./modules/category/category.routes";
import commissionRoutes from "./modules/commission/commission.routes";
import complainRoutes from "./modules/complain/complain.routes";
import contactRoutes from "./modules/contact/contact.routes";
import courierRoutes from "./modules/courier_service/courier.routes";
import csvUploadRoutes from "./modules/csvUpload/csvUpload.routes";
import customerRoutes from "./modules/customer/customer.routes";
import imageRoutes from "./modules/images/image.routes";
import orderRoutes from "./modules/order/order.routes";
import packageRoutes from "./modules/package/package.routes";
import pathaoRoutes from "./modules/pathao_courier/pathao.routes";
import productRoutes from "./modules/product/product.routes";
import reportRoutes from "./modules/report/report.routes";
import reminderRoutes from "./modules/reminder/reminder.routes";
import subcategoryRoutes from "./modules/subcategory/subcategory.routes";
import { startReminderScheduler } from "./jobs/reminder.job";
import { startPackageExpiryScheduler } from "./jobs/packageExpiry.job";

// REMOVE these route registrations:
app.use("/api/v1/addresses", addressRoutes);
app.use("/api/v1/products", productRoutes);
app.use("/api/v1/images", imageRoutes);
app.use("/api/v1/customers", customerRoutes);
app.use("/api/v1/categories", categoryRoutes);
app.use("/api/v1/complains", complainRoutes);
app.use("/api/v1/subcategories", subcategoryRoutes);
app.use("/api/v1/orders", orderRoutes);
app.use("/api/v1/commissions", commissionRoutes);
app.use("/api/v1/packages", packageRoutes);
app.use("/api/v1/groups", groupRoutes);
app.use("/api/v1/contacts", contactRoutes);
app.use("/api/v1/couriers", courierRoutes);
app.use("/api/v1/pathao", pathaoRoutes);
app.use("/api/v1/attendance", attendanceRoutes);
app.use("/api/v1/audit", auditRoutes);
app.use("/api/v1/reports", reportRoutes);
app.use("/api/v1/csv", csvUploadRoutes);

// REMOVE scheduler calls:
startReminderScheduler().catch((err) => {...});
startPackageExpiryScheduler().catch((err) => {...});
```

**Keep these imports:**
```typescript
import authRoute from "./modules/auth/auth.routes";
import roleRoutes from "./modules/role/role.routes";
import notificationRoutes from "./modules/notification/notification.routes";
import userRoutes from "./modules/user/user.routes";
import { organizationRoutes, adminOrganizationRoutes } from "./modules/organization";
import { analyticsRoutes } from "./modules/analytics/analytics.routes";
import { supportRoutes } from "./modules/support/support.routes";
import { broadcastRoutes } from "./modules/broadcast/broadcast.routes";
import { globalSettingsRoutes } from "./modules/settings/global-settings.routes";
import landlordRoleRoutes from "./modules/role/landlord-role.routes";
import landlordUserRoutes from "./modules/user/landlord-user.routes";
```

### 3. Clean Up `package.json`

Remove these scripts:
```json
{
  "scripts": {
    // REMOVE:
    "seed:attendances": "...",
    "seed:settings": "...",
    "db:seed:customers": "...",
    "db:seed:products": "...",
    "db:seed:users": "...",
    "db:seed:addresses": "...",
    "db:seed:orders": "...",
    "db:seed:packages": "...",
    "db:seed:complete": "...",
    "test": "jest"
  }
}
```

Keep only:
```json
{
  "name": "saas-backend-starter",
  "description": "Multi-tenant SaaS platform with auth, RBAC, subscriptions, and notifications",
  "scripts": {
    "postinstall": "npm run generate:landlord && npm run generate:tenant",
    "build": "tsc",
    "db:config": "ts-node src/scripts/update-db-provider.ts",
    "generate:landlord": "npm run db:config && npx prisma generate --schema=./prisma/landlord/schema",
    "generate:tenant": "npm run db:config && npx prisma generate --schema=./prisma/tenant/schema",
    "start": "node dist/index.js",
    "dev": "ts-node-dev --respawn --transpile-only src/index.ts",
    "migrate": "npx prisma migrate dev",
    "migrate:reset": "npx prisma migrate reset",
    "seed": "ts-node -r dotenv/config -P ./prisma/tsconfig.json prisma/seed/masterSeed.ts",
    "seed:rbac": "ts-node -r dotenv/config -P ./prisma/tsconfig.json prisma/seed/rbacSeed.ts",
    "seed:landlord": "ts-node -r dotenv/config -P ./prisma/tsconfig.json prisma/seed/landlordSeed.ts",
    "seed:tenant": "ts-node -r dotenv/config -P ./prisma/tsconfig.json prisma/seed/tenantSeed.ts"
  }
}
```

### 4. Update `README.md`

Replace the entire README with a SaaS-focused documentation that explains:
- Multi-tenant architecture
- Authentication & RBAC
- Subscription management
- Feature gating
- How to customize for their SaaS

---

## What You'll Have After Cleanup ✨

A **clean, production-ready SaaS starter** with:

```
project-root/
├── src/
│   ├── modules/
│   │   ├── auth/           ✅ Authentication
│   │   ├── user/           ✅ User management
│   │   ├── role/           ✅ RBAC
│   │   ├── organization/   ✅ Multi-tenant + subscriptions
│   │   ├── notification/   ✅ Notifications
│   │   ├── analytics/      ✅ Usage tracking
│   │   ├── support/        ✅ Support tickets
│   │   ├── broadcast/      ✅ Announcements
│   │   ├── audit/          ✅ Compliance
│   │   └── settings/       ✅ Configuration
│   ├── services/           ✅ Cache, Redis, WebSocket, Email, Uploads
│   ├── middlewares/        ✅ Auth, RBAC, Plan gating, Rate limiting
│   ├── jobs/
│   │   └── reminder.job.ts ✅ Keep for custom reminders
│   ├── config/             ✅ Database, Redis configs
│   ├── utils/              ✅ Logging, helpers
│   └── index.ts            ✅ Clean app setup
├── prisma/
│   ├── landlord/schema/    ✅ All SaaS schemas
│   ├── tenant/schema/      ✅ Core tenant schemas
│   └── seed/               ✅ Seeding scripts
├── package.json            ✅ Clean dependencies
├── tsconfig.json           ✅ TypeScript config
├── .env.example            ✅ Environment template
└── README.md               ✅ SaaS documentation
```

---

## Commands to Complete Cleanup

**Run in terminal:**
```bash
cd "d:\prisma setup with role based access"

# Delete all business modules
rm -rf src/modules/address src/modules/attendance src/modules/category src/modules/commission src/modules/complain src/modules/contact src/modules/courier_service src/modules/csvUpload src/modules/customer src/modules/images src/modules/order src/modules/package src/modules/pathao_courier src/modules/product src/modules/reminder src/modules/report src/modules/subcategory
```

**Then manually edit:**
1. `src/index.ts` - Remove deleted module imports and routes
2. `package.json` - Clean up scripts
3. `README.md` - Document SaaS features

**Done! 🎉**
