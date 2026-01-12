# Optilux CRM - Multi-Tenant SaaS Backend

A scalable, enterprise-grade CRM backend built with **Node.js**, **Express**, **TypeScript**, and **Prisma**. This system implements a robust **Multi-Database Multi-Tenancy** architecture, ensuring complete data isolation and performance for every tenant.

## 🚀 Features

- **Multi-Tenant Architecture**:
  - **Database Isolation**: Separate database (schema) per tenant for maximum security.
  - **Shared Landlord DB**: Centralized management of tenants, users, and subscriptions.
- **Advanced Authentication**:
  - Dual-database login flow (Landlord → Tenant).
  - JWT-based stateless authentication with tenant context.
- **Role-Based Access Control (RBAC)**: secure permission management per tenant.
- **High Performance**:
  - **Redis Caching**: Tenant-aware caching for high-frequency data.
  - **Redis Pub/Sub**: Scalable real-time WebSocket events.
- **Background Processing**: BullMQ integration for asynchronous tasks (emails, reports).
- **Real-Time Updates**: WebSocket integration for instant notifications.

---

## 🏗 Architecture

The system uses a **Hybrid Multi-Tenant** approach:

1.  **Landlord Database**:
    - Stores **Organizations** (Tenants), **Users** (Auth info), and **Subscriptions**.
    - Connects via `LandlordPrismaClient`.

2.  **Tenant Databases**:
    - Each Organization has its own isolated database schema.
    - Stores business data: **Customers**, **Products**, **Orders**, **Roles**, etc.
    - Connects via `TenantConnectionManager` which dynamically creates/caches connections based on the `tenantSlug`.

3.  **Infrastructure**:
    - **Redis**: Used for caching (`CacheService`) and WebSocket message distribution (`RedisPub/Sub`).
    - **PostgreSQL**: Primary data store.

---

## 🛠 Prerequisites

Ensure you have the following installed:

- **Node.js**: v18 or higher
- **PostgreSQL**: v14 or higher
- **Redis**: v6 or higher (Required for Caching & WebSockets)
- **pnpm** or **npm**

---

## ⚡ Installation & Setup

### 1. Clone the Repository

```bash
git clone <repository_url>
cd optilux-backend
```

### 1.1 Notification Configuration

The system performs automatic checks for expiring subscriptions. You can configure the notification window:

```bash
# In your .env file
EXPIRY_NOTIFICATION_DAYS=3  # Default: 3. Number of days before expiry to send notification.
```

### 2. Install Dependencies

```bash
npm install
# OR
pnpm install
```

### 3. Environment Configuration

Create a `.env` file in the root directory (see `.env.example`).

### 4. Database Setup

This project manages two sets of Prisma schemas. You must generate clients for both.

**Generate Prisma Clients:**

```bash
npm run generate:landlord
npm run generate:tenant
```

**Run Migrations (Landlord):**

```bash
npx prisma migrate dev --schema=./prisma/landlord/schema
```

> [!TIP]
> If you encounter "drift detected" during migration in development, you can quickly sync the schema using:
> `npx prisma db push --schema=./prisma/landlord/schema`

**Seed Databases:**

- **Seed All (Full SaaS Setup):**
  This initializes the Landlord DB and creates a demo SaaS tenant environment for all organizations.

  ```bash
  npm run seed:saas
  ```

- **Seed Landlord Only:**
  Initializes only the Landlord database with plans, features, and coupons.

  ```bash
  npm run seed:landlord
  ```

- **Seed Specific Tenant:**
  Initializes data for a specific tenant. Requires environment variables.
  ```bash
  CURRENT_ORG_ID=1 CURRENT_ORG_SLUG=optilux-bd DATABASE_URL=postgresql://user:pass@localhost:5432/crm_tenant_optilux-bd npm run seed:tenant
  ```

### 5. Start the Server

```bash
npm run dev
```

The server will start on `http://localhost:3000`.

---

## 📖 API Documentation

All API routes are prefixed with `/api/v1`.

### 🔐 Headers & Authentication

| Context               | Required Headers                                             | Description                                                                                  |
| :-------------------- | :----------------------------------------------------------- | :------------------------------------------------------------------------------------------- |
| **Landlord / Public** | `Content-Type: application/json`                             | For Login, Signup, creating Organizations.                                                   |
| **Tenant Operations** | `Authorization: Bearer <token>` <br> `X-Tenant-Slug: <slug>` | For accessing tenant-specific data. `X-Tenant-Slug` ensures you access the correct database. |

---

### 1. Authentication (Global)

#### **Login**

`POST /auth/login`
Authenticates a user and returns a tenant-specific access token.

- **Payload:**
  ```json
  {
    "email": "user@example.com", // Valid email (required)
    "password": "Password123!" // Minimum 1 character (required)
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "data": {
      "accessToken": "eyJhbG...",
      "refreshToken": "eyJhbG...",
      "user": { "id": 1, "name": "John Doe", "email": "..." },
      "tenant": { "id": 1, "name": "My Org", "slug": "my-org" }
    }
  }
  ```

#### **Register (Onboarding)**

`POST /organizations/register`
Creates a new organization, provisions its database, and creates the owner user.

- **Payload:**
  ```json
  {
    "organization": {
      "name": "Optilux BD", // String (required)
      "email": "org@optilux.com", // Valid email (required)
      "phone": "+88017...", // Optional
      "website": "optilux.com", // Optional
      "slug": "optilux-bd" // Optional (auto-generated if not provided)
    },
    "owner": {
      "name": "Admin Name", // Min 2 chars (required)
      "email": "admin@optilux.com" // Valid email (required)
    },
    "password": "SecurePassword123!" // Min 8 chars, 1 Upper, 1 Lower, 1 Number, 1 Special (required)
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "message": "Organization created successfully",
    "data": {
      "organization": { "id": 1, "slug": "optilux-bd", "apiKey": "olx_..." },
      "owner": { "id": 1, "email": "admin@optilux.com" }
    }
  }
  ```

---

### 3. SaaS Subscription & Landlord Features

The Landlord manages subscription plans, features, and coupons globally. Tenants access features and are bound by limits based on their active plan.

#### **Subscription Plans & Features**

The system supports tiered plans (e.g., Starter, Professional, Enterprise) with specific feature gating.

- **Available Plans**:
  - `Starter`: Free plan with basic features (max 5 users, 50 customers).
  - `Professional`: Paid plan with advanced features like "Full API Access" and "Advanced Reports".
  - `Enterprise`: Full access to all features and custom limits.

- **Enforcement**: Features are enforced via `requirePlanFeature` middleware using standard keys like `advanced_reports` or `custom_domain`.

#### **Pricing & Coupon System**

- **Flexible Pricing**: Supports both monthly and yearly billing cycles.
- **Coupon Support**: Landlord Admins can create and manage coupons with percentage or fixed-amount discounts.

#### **Subscription APIs**

| Method | Endpoint                          | Description                                      |
| :----- | :-------------------------------- | :----------------------------------------------- |
| `GET`  | `/subscriptions/plans`            | List all available subscription plans.           |
| `POST` | `/subscriptions/coupons/validate` | Validate a coupon code against a purchase price. |
| `POST` | `/subscriptions/calculate-price`  | Calculate final price after applying discounts.  |

**List Public Plans**
`GET /subscriptions/plans`

- **Response:**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": 1,
        "name": "Starter",
        "slug": "starter",
        "priceMonthly": "0",
        "priceYearly": "0",
        "features": [{ "key": "users", "value": "5" }]
      }
    ]
  }
  ```

**Validate Coupon**
`POST /subscriptions/coupons/validate`

- **Payload:**
  ```json
  {
    "code": "SUMMER2024", // String (required)
    "amount": 100.0 // Number (optional, defaults to 0)
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "data": {
      "id": 1,
      "code": "SUMMER2024",
      "discountType": "PERCENTAGE",
      "discountValue": "25",
      "minPurchase": "50",
      "maxDiscount": "500",
      "expiresAt": "2024-12-31T23:59:59.000Z",
      "isActive": true
    }
  }
  ```

**Calculate Price**
`POST /subscriptions/calculate-price`

- **Payload:**
  ```json
  {
    "planId": 1, // Number (required)
    "cycle": "MONTHLY", // "MONTHLY" or "YEARLY" (required)
    "couponCode": "SUMMER2024" // String (optional)
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "data": {
      "basePrice": 29.99,
      "discount": 5.0,
      "finalPrice": 24.99,
      "cycle": "MONTHLY"
    }
  }
  ```

#### **Subscription Plan Management (Landlord Admin)**

| Method   | Endpoint                   | Description                                       |
| :------- | :------------------------- | :------------------------------------------------ |
| `POST`   | `/admin/plans`             | Create a new subscription plan.                   |
| `GET`    | `/admin/plans`             | List all subscription plans (including disabled). |
| `PUT`    | `/admin/plans/:id`         | Update an existing plan.                          |
| `DELETE` | `/admin/plans/:id`         | Delete a plan (if no subscribers).                |
| `POST`   | `/admin/plans/:id/enable`  | Enable a plan.                                    |
| `POST`   | `/admin/plans/:id/disable` | Disable a plan.                                   |

**Create Plan**
`POST /admin/plans`

- **Payload:**
  ```json
  {
    "name": "Enterprise",
    "slug": "enterprise",
    "description": "For large businesses",
    "priceMonthly": 99.99,
    "priceYearly": 999.99,
    "maxUsers": 50,
    "maxCustomers": 5000,
    "maxStorage": 10240,
    "isPublic": true,
    "features": [
      {
        "name": "API Access",
        "key": "api_access",
        "value": "true",
        "description": "Full access to API"
      },
      { "name": "Custom Domain", "key": "custom_domain", "value": "true" }
    ]
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "data": {
      "id": 5,
      "name": "Enterprise",
      "slug": "enterprise",
      "priceMonthly": "99.99",
      "isActive": true,
      "features": [...]
    }
  }
  ```

**Update Plan**
`PUT /admin/plans/:id`

- **Payload:**
  ```json
  {
    "priceMonthly": 109.99,
    "isPublic": false
  }
  ```
- **Response:** (Returns updated plan object)

**Enable/Disable Plan**
`POST /admin/plans/:id/enable`
`POST /admin/plans/:id/disable`

- **Response:**
  ```json
  {
    "success": true,
    "message": "Plan enabled successfully",
    "data": { "id": 5, "isActive": true }
  }
  ```

**Delete Plan**
`DELETE /admin/plans/:id`

- **Response:**
  ```json
  {
    "success": true,
    "message": "Subscription plan deleted successfully"
  }
  ```

#### **Coupon Management (Landlord Admin)**

| Method   | Endpoint                     | Description                   |
| :------- | :--------------------------- | :---------------------------- |
| `POST`   | `/admin/coupons`             | Create a new discount coupon. |
| `GET`    | `/admin/coupons`             | List all coupons.             |
| `PUT`    | `/admin/coupons/:id`         | Update an existing coupon.    |
| `DELETE` | `/admin/coupons/:id`         | Delete a coupon.              |
| `POST`   | `/admin/coupons/:id/enable`  | Enable a coupon.              |
| `POST`   | `/admin/coupons/:id/disable` | Disable a coupon.             |

**Create Coupon**
`POST /admin/coupons`

- **Payload:**
  ```json
  {
    "code": "SUMMER2024", // Unique string (required)
    "discountType": "PERCENTAGE", // PERCENTAGE, FIXED_AMOUNT (required)
    "discountValue": 25.0, // Number (required)
    "expiresAt": "2024-12-31T23:59:59Z", // ISO Date or null (optional)
    "maxUses": 100, // Int (optional)
    "minPurchase": 50.0, // Decimal (optional)
    "maxDiscount": 500.0 // Decimal (optional)
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "data": {
      "id": 1,
      "code": "SUMMER2024",
      "discountType": "PERCENTAGE",
      "discountValue": "25",
      "expiresAt": "2024-12-31T23:59:59.000Z",
      "isActive": true
    }
  }
  ```

**Update Coupon**
`PUT /admin/coupons/:id`

- **Payload:**
  ```json
  {
    "code": "WINTER2024", // Optional
    "discountValue": 30.0, // Optional
    "isActive": false // Optional
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "data": {
      "id": 1,
      "code": "WINTER2024",
      "discountValue": "30",
      "isActive": false
    }
  }
  ```

**List Coupons**
`GET /admin/coupons`

- **Response:**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": 1,
        "code": "WINTER2024",
        "discountType": "PERCENTAGE",
        "isActive": false
      }
    ]
  }
  ```

**Enable/Disable Coupon**
`POST /admin/coupons/:id/enable`
`POST /admin/coupons/:id/disable`

- **Response:**
  ```json
  {
    "success": true,
    "message": "Coupon enabled successfully",
    "data": { "id": 1, "isActive": true }
  }
  ```

**Delete Coupon**
`DELETE /admin/coupons/:id`

- **Response:**
  ```json
  {
    "success": true,
    "message": "Coupon deleted successfully"
  }
  ```

#### **Manual Payment Flow**

**1. Initiate Manual Payment (Tenant)**
`POST /subscriptions/purchase/manual`
Initiates a payment request (e.g., via Bank Transfer).

- **Payload:**
  ```json
  {
    "planId": 2, // ID of the plan to purchase (required)
    "cycle": "MONTHLY", // MONTHLY or YEARLY (required)
    "transactionReference": "TXN_12345678", // Bank/Gateway Ref (required)
    "proofUrl": "https://active-storage.s3.../proof.jpg" // Optional
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "data": {
      "id": 1,
      "status": "PENDING",
      "amount": "29.99",
      "transactionReference": "TXN_12345678"
    }
  }
  ```

**2. Payment History (Tenant)**
`GET /subscriptions/history`
View all past payment logs and their status.

- **Response:**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": 1,
        "plan": { "name": "Professional" },
        "amount": "29.99",
        "status": "PENDING",
        "createdAt": "2024-03-20T10:00:00Z"
      }
    ]
  }
  ```

**3. Manage Payments (Landlord Admin)**

**List All Payments**
`GET /admin/payments?status=PENDING`
View payment logs. Supports filtering by status (`PENDING`, `PAID`, `REJECTED`).

- **Response:**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": 1,
        "organization": { "name": "Test Org" },
        "plan": { "name": "Professional" },
        "amount": "29.99",
        "status": "PENDING",
        "createdAt": "2024-03-20T10:00:00Z"
      }
    ]
  }
  ```

**Approve Payment**
`POST /admin/payments/:id/approve`
Approves a pending payment, activates the plan, and extends the expiry date.

- **Response:**
  ```json
  {
    "success": true,
    "data": {
      "id": 1,
      "status": "PAID",
      "updatedAt": "2024-03-21T10:00:00Z"
    }
  }
  ```

**Reject Payment**
`POST /admin/payments/:id/reject`
Rejects a pending payment.

- **Payload:**
  ```json
  {
    "reason": "Invalid transaction reference" // String (optional)
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "data": {
      "id": 1,
      "status": "REJECTED",
      "rejectionReason": "Invalid transaction reference",
      "updatedAt": "2024-03-21T10:05:00Z"
    }
  }
  ```

---

**4. Invoice Management**

**Download Invoice (Admin)**
`GET /admin/payments/:id/invoice`
Download the invoice PDF for a specific payment record.

- **Response:**
  - Returns a PDF file stream (`application/pdf`).
  - Header: `Content-Disposition: attachment; filename="invoice-INV-123.pdf"`

**Download Invoice (Tenant)**
`GET /subscriptions/payments/:id/invoice`
Download the invoice PDF for your own payment record.

- **Response:**
  - Returns a PDF file stream (`application/pdf`).
  - Header: `Content-Disposition: attachment; filename="invoice-INV-123.pdf"`
  - _Note_: Returns `403 Forbidden` if attempting to download another organization's invoice.

---

### 5. White-Label & Global Settings (Landlord Admin)

**Get Branding Config (Public)**
`GET /admin/settings/branding`
Returns the public branding configuration (Logo, Colors, Name) for the login page and dashboard.

- **Response:**
  ```json
  {
    "success": true,
    "data": {
      "siteName": "Optilux CRM",
      "logoUrl": "https://res.cloudinary...",
      "primaryColor": "#3b82f6",
      "secondaryColor": "#1e40af"
    }
  }
  ```

**Update Branding (Admin)**
`PUT /admin/settings/branding`
Update site name, description, colors, and support info.

- **Payload:**
  ```json
  {
    "siteName": "My WhiteLabel CRM",
    "primaryColor": "#ff0000",
    "supportEmail": "support@whitelabel.com"
  }
  ```

**Upload Logo**
`POST /admin/settings/branding/logo`
Upload the main dashboard logo.

- **Form Data:** `logo` (File)

**Upload Favicon**
`POST /admin/settings/branding/favicon`
Upload the site favicon.

- **Form Data:** `favicon` (File)

---

### 7. Dashboard & Analytics (Landlord Admin)

**Global Overview**
`GET /admin/analytics/overview`
Get high-level business metrics.

- **Response:**
  ```json
  {
    "success": true,
    "data": {
      "totalOrganizations": 50,
      "activeSubscriptions": 42,
      "mrr": 2500.0, // Monthly Recurring Revenue
      "churnRate": 2.5 // Percentage
    }
  }
  ```

**Growth Charts**
`GET /admin/analytics/growth?period=30d`
Get new organization signup trends calculated daily.

- **Query Params:** `period` (30d, 60d, 90d) - Default: 30d
- **Response:**
  ```json
  {
    "success": true,
    "data": [
      { "date": "2024-03-01", "count": 2 },
      { "date": "2024-03-02", "count": 0 },
      ...
    ]
  }
  ```

**Revenue Reports**
`GET /admin/analytics/revenue?groupBy=month`

- **Query Params:** `groupBy` (month, plan) - Default: month
- **Response (groupBy=month):**
  ```json
  {
    "success": true,
    "data": [
      { "month": "2024-01", "amount": 1200.0 },
      { "month": "2024-02", "amount": 1500.0 }
    ]
  }
  ```
- **Response (groupBy=plan):**
  ```json
  {
    "success": true,
    "data": [
      { "planId": 1, "planName": "Starter", "totalRevenue": 500.0 },
      { "planId": 2, "planName": "Pro", "totalRevenue": 2000.0 }
    ]
  }
  ```

---

### 8. Support Ticketing System

**Create Ticket**
`POST /support`
Any user (Landlord or Tenant) can create a ticket.

- **Payload:**
  ```json
  {
    "subject": "Payment Issue",
    "category": "BILLING", // BILLING, TECHNICAL, FEATURE_REQUEST, OTHER
    "priority": "HIGH", // LOW, MEDIUM, HIGH, URGENT
    "message": "I was charged twice."
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "message": "Ticket created",
    "data": { "id": 1, "status": "OPEN", ... }
  }
  ```

**List Tickets**
`GET /support`

- Tenants: Returns tickets for their organization.
- Admins: Returns all tickets (filterable).
- **Query Params:** `status`, `priority`, `orgId` (Admin only)
- **Response:**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": 1,
        "subject": "Payment Issue",
        "status": "OPEN",
        "updatedAt": "..."
      }
    ]
  }
  ```

**Get Ticket Details**
`GET /support/:id`

- Returns ticket details including message history.

**Reply to Ticket**
`POST /support/:id/reply`

- **Payload:**
  ```json
  { "message": "Here is the screenshot..." }
  ```

**Update Ticket (Admin)**
`PATCH /support/:id`
Update status or assignee.

- **Payload:**
  ```json
  {
    "status": "IN_PROGRESS", // OPEN, IN_PROGRESS, RESOLVED, CLOSED
    "assignedToId": 5
  }
  ```

---

### 9. Broadcast System (System-wide Announcements)

**Workflow Overview:**

1.  **Super Admin** creates a broadcast using the `POST /admin/broadcasts` endpoint. This message acts as a system-wide announcement (e.g., "Planned Maintenance").
2.  **Tenant Admins** (and other users) fetch active broadcasts upon login or dashboard load using `GET /admin/broadcasts`.
3.  The system checks which users have already read the message.
4.  When a user closes or acknowledges the announcement UI, the client calls `POST /admin/broadcasts/:id/read` to mark it as read, preventing it from appearing again for that specific user.
5.  Broadcasts automatically expire and disappear from lists after their `expiresAt` timestamp.

**Create Broadcast (Super Admin)**
`POST /admin/broadcasts`
Send an announcement to all tenant admins.

- **Payload:**
  ```json
  {
    "title": "Scheduled Maintenance",
    "message": "System will be down on Sunday at 2 AM.",
    "type": "MAINTENANCE", // INFO, WARNING, MAINTENANCE, URGENT
    "expiresAt": "2024-12-31T23:59:59Z" // Optional
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "message": "Broadcast created successfully",
    "data": { "id": 1, "title": "...", "isActive": true }
  }
  ```

**List Active Broadcasts**
`GET /admin/broadcasts`
Returns all active broadcasts that haven't expired. Includes read status.

- **Response:**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": 1,
        "title": "...",
        "type": "INFO",
        "isRead": false, // If the current user has read it
        "createdAt": "..."
      }
    ]
  }
  ```

**Mark Broadcast as Read**
`POST /admin/broadcasts/:id/read`

- **Response:**
  ```json
  { "success": true, "message": "Marked as read" }
  ```

---

**5. Manage Tenants (Landlord Admin)**

**List All Organizations**
`GET /api/v1/admin/organizations`
Returns a paginated list of tenants with their active plan and expiry date.

- **Response:**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": 1,
        "name": "Optilux BD",
        "slug": "optilux-bd",
        "plan": "Professional",
        "planExpiresAt": "2024-12-31T23:59:59.000Z",
        "isActive": true
      }
    ],
    "pagination": { "page": 1, "limit": 20, "total": 1 }
  }
  ```

**Get Single Tenant**
`GET /api/v1/admin/organizations/:id`
Returns detailed information about a specific tenant.

- **Response:**
  ```json
  {
    "success": true,
    "data": {
      "id": 1,
      "name": "Optilux BD",
      "plan": { "name": "Professional", "priceMonthly": "29.99" },
      "planExpiresAt": "2024-12-31T23:59:59.000Z",
      "isActive": true,
      "owner": { "email": "admin@optilux.com" }
    }
  }
  ```

**Update Tenant**
`PUT /api/v1/admin/organizations/:id`
Updates organization details.

- **Payload:**
  ```json
  {
    "name": "Optilux Updated", // String (optional)
    "email": "new-email@optilux.com", // Valid email (optional)
    "phone": "+88018...", // String (optional)
    "website": "optilux-new.com", // String (optional)
    "timezone": "Asia/Dhaka", // String (optional)
    "currency": "BDT" // String (optional)
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "message": "Organization updated successfully",
    "data": {
      "id": 1,
      "name": "Optilux Updated",
      "email": "new-email@optilux.com",
      "phone": "+88018...",
      "website": "optilux-new.com",
      "plan": { "name": "Professional" },
      "isActive": true
    }
  }
  ```

**Disable Tenant**
`POST /admin/organizations/:id/disable`
Sets `isActive` to `false`. The tenant will be disabled.

- **Response:**
  ```json
  {
    "success": true,
    "message": "Organization disabled successfully",
    "data": {
      "id": 1,
      "isActive": false
    }
  }
  ```

**Enable Tenant**
`POST /admin/organizations/:id/enable`
Sets `isActive` to `true`.

- **Response:**

  ```json
  {
    "success": true,
    "message": "Organization enabled successfully",
    "data": {
      "id": 1,
      "isActive": true
    }
  }
  ```

  ```

  ```

---

---

### 5. Landlord Role & User Management (Landlord Admin)

**List Roles**
`GET /api/v1/admin/roles`

- **Response:**
  ```json
  {
    "success": true,
    "message": "Roles retrieved successfully",
    "data": [
      {
        "id": 1,
        "name": "Order Manager",
        "description": "Can manage orders",
        "permissions": [...]
      }
    ]
  }
  ```

**Create Role**
`POST /api/v1/admin/roles`

- **Payload:**
  ```json
  {
    "name": "Order Manager",
    "description": "Can manage orders and payments",
    "permissionKeys": ["orders.manage", "payments.approve", "payments.reject"]
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "message": "Role created successfully",
    "data": {
      "id": 2,
      "name": "Order Manager",
      "permissions": [...]
    }
  }
  ```

**Set Permissions**
`POST /api/v1/admin/roles/:id/permissions`

- **Payload:**
  ```json
  {
    "permissionKeys": ["payments.approve", "payments.reject"]
  }
  ```
- **Response:**
  ```json
  {
      "success": true,
      "message": "Permissions updated successfully",
      "data": { ... }
  }
  ```

**Create Landlord User (System/Admin User)**
`POST /api/v1/admin/users`
Creates a user with `organizationId: null`.

- **Payload:**
  ```json
  {
    "name": "John Staff",
    "email": "staff@platform.com",
    "password": "Password123!",
    "roleId": 2,
    "phone": "+88017..."
  }
  ```
- **Response:**
  ```json
  {
      "success": true,
      "message": "User created successfully",
      "data": {
          "id": 5,
          "name": "John Staff",
          "email": "staff@platform.com",
          "roles": [...]
      }
  }
  ```

---

### 6. Products & Inventory (Tenant Context)

#### **Create Product**

`POST /products/` (Requires `Authorization` & `X-Tenant-Slug`)

- **Payload:**
  ```json
  {
    "name": "Pro Keyboard", // String, 1-255 chars (required)
    "sku": "KB-PRO-001", // Alphanumeric, hyphen, underscore (required)
    "price": 4500.0, // Positive number (required)
    "discountPrice": 4000.0, // Optional, must be < price
    "stock": 50, // Non-negative integer (optional, default: 0)
    "description": "High quality...", // Optional, max 5000 chars
    "subCategoryId": 5, // Integer ID (optional)
    "status": "ACTIVE", // Enum: ACTIVE, INACTIVE, DRAFT, DISCONTINUED (optional)
    "tags": ["gaming", "mechanical"] // Array of strings (optional)
  }
  ```
- **Response:**
  ```json
  {
    "id": 10,
    "name": "Pro Keyboard",
    "sku": "KB-PRO-001",
    "price": 4500,
    "stock": 50,
    "status": "ACTIVE"
  }
  ```

#### **List Products**

`GET /products/`
Supports pagination, searching, and filtering via Query Parameters.

- **Query Parameters:**
  - `page`: Page number (default: 1)
  - `limit`: items per page (default: 10)
  - `search`: search by name/sku
  - `minPrice` / `maxPrice`: price filtering
  - `status`: Filter by status (ACTIVE, etc.)

---

### 3. Customers & CRM (Tenant Context)

#### **Create Customer**

`POST /customers/`

- **Payload:**
  ```json
  {
    "name": "Jane Smith", // 2-100 chars (required)
    "phone": "01712345678", // Valid BD mobile number (required)
    "email": "jane@example.com", // Optional
    "gender": "FEMALE", // MALE, FEMALE, OTHER (optional)
    "customerLevel": "SILVER" // Enum: BRONZE, SILVER, GOLD, etc. (optional)
  }
  ```
- **Response:**
  ```json
  {
    "id": 1,
    "name": "Jane Smith",
    "phone": "01712345678",
    "customerLevel": "SILVER"
  }
  ```

---

### 4. Orders & Sales (Tenant Context)

#### **Create Order**

`POST /orders/`

- **Payload:**
  ```json
  {
    "customerId": 1, // Required
    "addressId": 5, // Required
    "productId": 10, // Required if packageId not provided
    "quantity": 2 // Default: 1
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "data": {
      "orderId": 101,
      "totalAmount": 9000.0,
      "status": "PENDING"
    }
  }
  ```

---

### 5. Packages (Tenant Context)

#### **Create Package**

`POST /packages/`
Group multiple products into a single SKU with a discount.

- **Payload:**
  ```json
  {
    "name": "Gaming Bundle", // String (required)
    "sku": "PKG-GAMING-01", // Uppercase, numbers, hyphens only (required)
    "items": [
      // 2-20 items (required)
      { "productId": 10, "quantity": 1 },
      { "productId": 11, "quantity": 1 }
    ],
    "discountPrice": 7500.0 // Optional
  }
  ```
- **Response:**
  ```json
  {
    "id": 5,
    "name": "Gaming Bundle",
    "packagePrice": 8500,
    "discountPrice": 7500
  }
  ```

---

### 6. User & Role Management (Tenant Context)

#### **Create User (Staff)**

`POST /users/`

- **Payload:**
  ```json
  {
    "name": "Staff User", // Required
    "email": "staff@org.com", // Required
    "password": "Password123!", // Required
    "roleId": 2 // Optional
  }
  ```

#### **Create Role**

`POST /roles/`

- **Payload:**
  ```json
  {
    "name": "Manager", // Required
    "description": "Store manager", // Optional
    "permissions": ["product:create", "order:view"] // Array of strings
  }
  ```

---

### 7. Reports & Analytics (Tenant Context)

| Method | Endpoint            | Description                                 |
| :----- | :------------------ | :------------------------------------------ |
| `GET`  | `/reports/overview` | Dashboard stats (total sales, orders, etc.) |
| `GET`  | `/reports/daily`    | Sales graph data for recent days            |
| `GET`  | `/reports/product`  | Performance metrics per product             |

---

---

## 🧪 Verification

To verify full system health including the API:

```bash
npx ts-node src/scripts/verify_tenancy.ts
```

## 🧪 Testing

The project includes unit tests for Landlord features to check core business logic correctness.

The project uses **Jest** for unit testing.

### Run Unit Tests

To run specific unit tests:

```bash
# Run all tests
npx jest

# Landlord Role & Permission Tests
npx jest tests/unit/role/landlord-role.service.test.ts

# Auth Service Tests
npx jest tests/unit/auth/auth.service.test.ts

# User Service Tests
npx jest tests/unit/user/user.service.test.ts

# Tenant Role Service Tests
npx jest tests/unit/role/role.service.test.ts

# All Admin White Label & Global Settings Feature Tests
npx jest tests/unit/settings/global-settings.service.test.ts

# All Admin Analytics Feature Tests
npx jest tests/unit/analytics/analytics.service.test.ts

# Support Ticket Service Tests
npx jest tests/unit/support/support.service.test.ts

# Broadcast Service Tests
npx jest tests/unit/broadcast/broadcast.service.test.ts

# All Landlord Feature Tests
npx jest tests/unit/landlord
```

## 📄 License

MIT © Optilux

---
