# Multi-Tenant SaaS Starter - Essential Components Checklist

## ✅ KEEP - Core SaaS Essential Modules

### 1. **Authentication & Authorization**
- ✅ `src/modules/auth/` - Login, register, JWT tokens, password reset
- ✅ `src/modules/user/` - User management (both landlord and tenant)
- ✅ `src/modules/role/` - Role-based access control (RBAC)
- ✅ `src/modules/organization/` - Multi-tenant organization management

### 2. **SaaS Features** (Essential for SaaS)
- ✅ `src/modules/settings/` - Tenant & global settings
- ✅ `src/modules/analytics/` - Usage tracking & metrics
- ✅ `src/modules/support/` - Customer support ticketing
- ✅ `src/modules/broadcast/` - System announcements
- ✅ Subscription management (from organization module)

### 3. **Notifications**
- ✅ `src/modules/notification/` - Notification system with push support

### 3. **Core Services**
- ✅ `src/services/cache.service.ts` - Redis caching
- ✅ `src/services/pubsub.service.ts` - Redis pub/sub for real-time
- ✅ `src/services/websocket.service.ts` - WebSocket/Socket.io integration
- ✅ `src/services/emailService.ts` - Email notifications
- ✅ `src/services/cloudinaryService.ts` - File/image uploads
- ✅ `src/services/session.service.ts` - Session management
- ✅ `src/services/TenantProvisioningService.ts` - Tenant database provisioning

### 4. **Middleware**
- ✅ `src/middlewares/authMiddleware.ts` - JWT authentication
- ✅ `src/middlewares/permissionMiddleware.ts` - Permission checks
- ✅ `src/middlewares/tenantMiddleware.ts` - Multi-tenant context
- ✅ `src/middlewares/rateLimiter.ts` - Rate limiting
- ✅ `src/middlewares/errorHandler.ts` - Global error handling
- ✅ `src/middlewares/correlationIdMiddleware.ts` - Request tracing
- ✅ `src/middlewares/uploadMiddleware.ts` - File upload handling
- ✅ `src/middlewares/superAdminMiddleware.ts` - Super admin checks

### 5. **Infrastructure**
- ✅ `src/config/` - Database, Redis, configurations
- ✅ `src/utils/` - Logger, graceful shutdown, helpers
- ✅ `src/routes/health.ts` - Health check endpoint
- ✅ `src/jobs/` - Background job processing (BullMQ)

### 6. **Prisma Schemas (Landlord)**
- ✅ `prisma/landlord/schema/datasource.prisma`
- ✅ `prisma/landlord/schema/generator.prisma`
- ✅ `prisma/landlord/schema/enum.prisma`
- ✅ `prisma/landlord/schema/user.prisma`
- ✅ `prisma/landlord/schema/roles.prisma`
- ✅ `prisma/landlord/schema/organization.prisma`
- ✅ `prisma/landlord/schema/notification.prisma`
- ✅ `prisma/landlord/schema/refreshToken.prisma`
- ✅ `prisma/landlord/schema/auditLog.prisma`
- ✅ `prisma/landlord/schema/subscription.prisma` - **SaaS billing/plans**
- ✅ `prisma/landlord/schema/saas.prisma` - **SaaS features**
- ✅ `prisma/landlord/schema/support.prisma` - **Support tickets**
- ✅ `prisma/landlord/schema/broadcast.prisma` - **Announcements**
- ✅ `prisma/landlord/schema/settings.prisma` - **Global settings**

### 7. **Prisma Schemas (Tenant)**
- ✅ `prisma/tenant/schema/datasource.prisma`
- ✅ `prisma/tenant/schema/generator.prisma`
- ✅ `prisma/tenant/schema/enum.prisma`
- ✅ `prisma/tenant/schema/user.prisma`
- ✅ `prisma/tenant/schema/roles.prisma`
- ✅ `prisma/tenant/schema/notification.prisma`
- ✅ `prisma/tenant/schema/refreshToken.prisma`
- ✅ `prisma/tenant/schema/auditLog.prisma`
- ✅ `prisma/tenant/schema/settings.prisma` - **Tenant-specific settings**

### 8. **Dependencies to Keep**
```json
{
  "core": [
    "express",
    "typescript",
    "prisma",
    "@prisma/client"
  ],
  "auth": [
    "jsonwebtoken",
    "bcrypt",
    "bcryptjs"
  ],
  "redis": [
    "ioredis",
    "bullmq"
  ],
  "websockets": [
    "socket.io"
  ],
  "notifications": [
    "web-push"
  ],
  "email": [
    "nodemailer",
    "@sendgrid/mail",
    "mailgun.js"
  ],
  "uploads": [
    "multer",
    "cloudinary"
  ],
  "utilities": [
    "dotenv",
    "helmet",
    "cors",
    "cookie-parser",
    "pino",
    "pino-http",
    "zod"
  ]
}
```

---

## ❌ REMOVE - Business-Specific Modules

### 1. **Business Logic Modules** (Not needed for auth starter)
- ❌ `src/modules/address/` - Address management
- ❌ `src/modules/customer/` - Customer management
- ❌ `src/modules/order/` - Order processing
- ❌ `src/modules/product/` - Product catalog
- ❌ `src/modules/category/` - Product categories
- ❌ `src/modules/subcategory/` - Product subcategories
- ❌ `src/modules/package/` - Package management
- ❌ `src/modules/commission/` - Commission calculations
- ❌ `src/allocation/` - Resource allocation
- ❌ `src/modules/contact/` - Contact management

### 2. **Domain-Specific Features**
- ❌ `src/modules/attendance/` - Attendance tracking
- ❌ `src/modules/audit/` - Audit logs (keep if you want audit trail)
- ❌ `src/modules/complain/` - Complaint management
- ❌ `src/modules/courier_service/` - Courier integration
- ❌ `src/modules/pathao_courier/` - Pathao courier specific
- ❌ `src/modules/reminder/` - Reminder system
- ❌ `src/modules/report/` - Reporting system
- ❌ `src/modules/images/` - Image gallery
- ❌ `src/modules/csvUpload/` - CSV upload features
SaaS Features** (KEEP for SaaS - moved to KEEP section above)
- ✅ `src/modules/analytics/` - **KEEP** - Usage tracking essential for SaaS
- ✅ `src/modules/support/` - **KEEP** - Customer support system
- ✅ `src/modules/broadcast/` - **KEEP** - System announcements
- ✅ `src/modules/settings/` - **KEEP** - Tenant & global settings
- ❌ `src/modules/settings/` - Settings (unless you want global settings)

### 4. **Prisma Schemas to Remove (Tenant)**
- ❌ `prisma/tenant/schema/address.prisma`
- ❌ `prisma/tenant/schema/allocation.prisma`
- ❌ `prisma/tenant/schema/attendance.prisma`
- ❌ `prisma/tenant/schema/category.prisma`
- ❌ `prisma/tenant/schema/complain.prisma`
- ❌ `prisma/tenant/schema/courier.prisma`
- ❌ `prisma/tenant/schema/customer.prisma`
- ❌ `prisma/tenant/schema/Order.prisma`
- ❌ `prisma/tenant/schema/package.prisma`
- ❌ `prisma/tenant/schema/pathao.prisma`
- ❌ `prisma/tenant/schema/product.prisma`
- ❌ `prisma/tenant/schema/reminder.prisma`
- ❌ `prisma/tenant/schema/settings.prisma`

### 5. **Prisma Schemas (Landlord) - All KEPT for SaaS**
- ✅ `prisma/landlord/schema/support.prisma` - **KEEP** - Essential for SaaS
- ✅ `prisma/landlord/schema/settings.prisma` - **KEEP** - Essential for SaaS
- ✅ `prisma/landlord/schema/broadcast.prisma` - **KEEP** - Essential for SaaS
- ✅ `prisma/landlord/schema/subscription.prisma` - **KEEP** - Essential for billing
- ✅ `prisma/landlord/schema/saas.prisma` - **KEEP** - Essential for SaaS features

### 6. **Test & Development Files**
- ❌ All `*.postman_collection.json` files
- ❌ `environments/` folder (Postman environments)
- ❌ `postmanCollection/` folder
- ❌ `requests/` folder
- ❌ `tests/` folder (unless you want to keep for future tests)
- ❌ `uploads/` folder
- ❌ `scripts/` folder (bash scripts)
- ❌ `*.sh` files (shell scripts)
- ❌ `*.csv` files
- ❌ `integration-test-socket.*` files
- ❌ `generate-customer-ids.js`
- ❌ `test-notification.js`
- ❌ `verify-*.ts` files
- ❌ `project.md` (project-specific docs)
- ❌ `add_indexes.sql`

### 7. **Dependencies to Remove**
```json
{
  "remove": [
    "@faker-js/faker",
    "@types/jest",
    "@types/pdfkit",
    "@types/sendgrid",
    "jest",
    "ts-jest",
    "socket.io-client",
    "csv-parser",
    "pdfkit",
    "axios",
    "form-data"
  ]
}
```

### 8. **Package.json Scripts to Remove**
- ❌ `seed:attendances`
- ❌ `seed:settings`
- ❌ `create:admin`
- ❌ `db:seed:customers`
- ❌ `db:seed:products`
- ❌ `db:seed:users:bulk`
- ❌ `db:seed:addresses`
- ❌ `db:seed:orders`
- ❌ `db:seed:packages`
- ❌ `db:seed:complete`
- ❌ `test`

---

## 📋 Clean Minimal Package.json Scripts

```json
{
  "scripts": {
    "postinstall": "npm run generate:landlord && npm run generate:tenant",
    "build": "tsc",
    "db:config": "ts-node src/scripts/update-db-provider.ts",
    "generate:landlord": "npm run db:config && npx prisma generate --schema=./prisma/landlord/schema",
    "generate:tenant": "npm run db:config && npx prisma generate --schema=./prisma/tenant/schema",
    "start": "node dist/index.js",
    "dev": "ts-node-dev --respawn --transpile-only src/index.ts",
    "migrate:landlord": "npx prisma migrate dev --schema=./prisma/landlord/schema",
    "migrate:tenant": "npx prisma migrate dev --schema=./prisma/tenant/schema",
    "seed:landlord": "ts-node -r dotenv/config -P ./prisma/tsconfig.json prisma/seed/landlordSeed.ts",
    "seed:tenant": "ts-node -r dotenv/config -P ./prisma/tsconfig.json prisma/seed/tenantSeed.ts",
    "seed:rbac": "ts-node -r dotenv/config -P ./prisma/tsconfig.json prisma/seed/rbacSeed.ts"
  }
}
```

---

## 🗂️ Final Clean SaaS Structure

```
project-root/
├── src/
│   ├── config/           # Database, Redis config
│   ├── middlewares/      # Auth, permissions, tenant, rate limit
│   ├── modules/
│   │   ├── auth/        # ✅ Login, register, tokens
│   │   ├── user/        # ✅ User management
│   │   ├── role/        # ✅ RBAC
│   │   ├── organization/# ✅ Multi-tenancy + subscriptions
│   │   ├── notification/# ✅ Notifications
│   │   ├── analytics/   # ✅ Usage tracking
│   │   ├── support/     # ✅ Support tickets
│   │   ├── broadcast/   # ✅ Announcements
│   │   └── settings/    # ✅ Settings management
│   ├── services/        # Cache, Redis, WebSocket, Email, Cloudinary
│   ├── utils/           # Logger, helpers
│   ├── jobs/            # Background jobs
│   ├── routes/          # Health check
│   └── index.ts         # Main app
├── prisma/
│   ├── landlord/schema/ # Landlord schema files
│   ├── tenant/schema/   # Tenant schema files
│   └── seed/            # Seed scripts
├── public/              # Static files (sw.js for PWA)
├── package.json
├── tsconfig.json
├── .env.example
└── README.md
```omplete SaaS Starter Features)

### 1. **Multi-Tenant Architecture**
   - Separate database per tenant
   - Landlord DB for organizations & users
   - Dynamic tenant connection management
   - Tenant provisioning service

### 2. **Complete Authentication & Authorization**
   - JWT access & refresh tokens
   - Password reset flow
   - Email verification
   - Session management
   - Role-based access control (RBAC)
   - Dynamic roles & permissions
   - Landlord & tenant-level roles

### 3. **SaaS Business Features**
   - **Subscription Management**: Plans, billing, trial periods
   - **Analytics**: Usage tracking, tenant metrics, dashboards
   - **Support System**: Ticket management, messaging
   - **Broadcast**: System-wide announcements
   - **Settings**: Global & tenant-specific configurations

### 4. **Redis Integration**
   - Caching service
   - Pub/Sub for WebSockets
   - BullMQ for background jobs
   - Session storage

### 5. **Notification System**
   - Push notifications (web-push)
   - Real-time via WebSockets
   - Email notifications
   - In-app notifications

### 6. **Infrastructure**
   - File uploads (Cloudinary)
   - Email service (multiple providers)
   - Rate limiting
   - Error handling
   - Audit logging
   - Request tracure**
   - File uploads (Cloudinary)
   - Email service (multiple providers)
   - Rate limiting
   - Error handling
   - Logging (Pino)
   - Health checks
   - Graceful shutdown
 for SaaS Starter

```bash
# Remove ONLY business-specific modules (KEEP SaaS features)
rm -rf src/modules/{address,attendance,category,commission,complain,contact,courier_service,csvUpload,customer,images,order,package,pathao_courier,product,reminder,report,subcategory}

# Remove allocation
rm -rf src/allocation

# Remove tenant schemas (business-specific only)
cd prisma/tenant/schema
rm -f address.prisma allocation.prisma attendance.prisma category.prisma complain.prisma courier.prisma customer.prisma Order.prisma package.prisma pathao.prisma product.prisma reminder.prisma

# Keep tenant settings.prisma for SaaS!

# Remove test files and collections
cd ../../../
rm -rf *.postman_collection.json environments/ postmanCollection/ requests/ tests/ uploads/
rm -f *.sh add_indexes.sql *.csv integration-test-socket.* generate-customer-ids.js test-notification.js verify-*.ts project.md

# Remove business-specific jobs only
rm -f src/jobs/packageExpiry.job.ts src/jobs/csvImport.job.ts

# Keep reminder.job.ts - can be repurposed for SaaS notifications
```

### ✅ FINAL SaaS Setup with Plan-Based Functionality:
- `src/modules/organization/` - Includes subscription plans & feature gating
- `src/modules/analytics/` - Usage tracking & metrics
- `src/modules/support/` - Customer support ticketing  
- `src/modules/broadcast/` - System announcements
- `src/modules/settings/` - Tenant & global settings
- `src/modules/audit/` - Compliance & tracking
- `src/middlewares/planMiddleware.ts` - Feature gating based on plan
- `prisma/landlord/schema/subscription.prisma` - Plans, features, payments, coupons
- `prisma/landlord/schema/saas.prisma` - SaaS-specific models
```

### ⚠️ DO NOT REMOVE (Essential for SaaS):
- `src/modules/analytics/` - Track usage & metrics
- `src/modules/support/` - Customer support
- `src/modules/broadcast/` - Announcements
- `src/modules/settings/` - Configuration
- `src/modules/audit/` - Compliance & tracking
- `prisma/landlord/schema/subscription.prisma` - Billing
- `prisma/landlord/schema/saas.prisma` - SaaS features
- `prisma/tenant/schema/settings.prisma` - Tenant configsprisma/tenant/schema
rm -f address.prisma allocation.prisma attendance.prisma category.prisma complain.prisma courier.prisma customer.prisma Order.prisma package.prisma pathao.prisma product.prisma reminder.prisma settings.prisma

# Remove landlord schemas (optional features)
cd ../../../prisma/landlord/schema
rm -f support.prisma settings.prisma broadcast.prisma saas.prisma subscription.prisma

# Remove test files and collections
cd ../../../
rm -rf *.postman_collection.json environments/ postmanCollection/ requests/ tests/ uploads/
rm -f *.sh add_indexes.sql *.csv integration-test-socket.* generate-customer-ids.js test-notification.js verify-*.ts project.md

# Remove unnecessary jobs
rm -f src/jobs/reminder.job.ts src/jobs/packageExpiry.job.ts
```
