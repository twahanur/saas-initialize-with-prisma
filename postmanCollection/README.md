# Postman Collection Documentation

## Overview

This directory contains a comprehensive Postman collection for the Optilux CRM Backend API. The collection is organized in a modular, folder-structured format for easy navigation and maintenance.

## Directory Structure

```
postmanCollection/
├── OptiluxCRM.postman_collection.json            # Main collection file (legacy)
├── customers.postman_collection.json             # Customer management endpoints
├── sales-commissions.postman_collection.json     # Sales & Commission endpoints
├── roles-permissions.postman_collection.json     # RBAC endpoints
├── roles.postman_collection.json                 # Role management
├── allocations-contacts.postman_collection.json  # 🆕 Team allocations & contact tracking
├── environments/                                  # Environment configurations
│   ├── local.postman_environment.json
│   └── production.postman_environment.json
├── requests/                                      # Detailed request documentation
│   ├── products.json
│   ├── customers.json
│   └── sales.json
├── README_ALLOCATIONS.md                         # 🆕 Full allocation system guide
├── QUICKSTART_ALLOCATIONS.md                     # 🆕 Quick start for allocations
└── README.md                                      # This file
```

## Quick Start

### 1. Import Collection

1. Open Postman
2. Click **Import** button
3. Select `OptiluxCRM.postman_collection.json`
4. The collection will be imported with all endpoints organized in folders

### 2. Import Environment

1. Click the **Environments** icon (gear icon) in Postman
2. Click **Import**
3. Select the appropriate environment file:
   - `environments/local.postman_environment.json` for local development
   - `environments/production.postman_environment.json` for production
4. Select the imported environment from the dropdown

### 3. Start Testing

1. Run the **Health Check** → **Health Status** endpoint to verify the API is running
2. Use **Authentication** → **Login** to get an access token
3. The token will be automatically saved to the environment variables
4. All authenticated endpoints will now work automatically

## Collection Structure

### 🏥 Health Check

Endpoints for monitoring API health and availability:
- **Health Status**: Full system health check
- **Health Live**: Liveness probe
- **Health Ready**: Readiness probe with database check

### 🔐 Authentication

User authentication and session management:
- **Register User**: Create new user account
- **Login**: Authenticate and get tokens (auto-saves tokens)
- **Get Profile**: Get authenticated user info
- **Logout**: Invalidate session
- **Refresh Token**: Get new access token
- And more password/email verification endpoints...

### 👥 User Management (Admin Only)

CRUD operations for user management:
- **Create User**: Add new user (Admin)
- **Get All Users**: List with pagination and filters
- **Get User by ID**: Get specific user details
- **Update User**: Modify user information
- **Delete User**: Remove user account

### 📍 Address Management

Address CRUD operations:
- **Create Address**: Add new address
- **Get Addresses**: List with pagination
- **Get Address by ID**: Get specific address
- **Update Address**: Modify address
- **Delete Address**: Remove address

### 📦 Product Management

Complete product management with advanced filtering:

#### Basic CRUD
- **Create Product**: Add new product
- **Get Product by ID**: Get specific product details
- **Update Product**: Modify product (full or partial)
- **Delete Product**: Remove product

#### Advanced Filtering & Search
- **Get All Products (Basic)**: Simple pagination
- **Get All Products (With Search)**: Search across multiple fields
- **Get All Products (Filter by Category)**: Category-specific products
- **Get All Products (Filter by Brand)**: Brand-specific products
- **Get All Products (Filter by Price Range)**: Min/max price filtering
- **Get All Products (In Stock Only)**: Available products only
- **Get All Products (Active Only)**: Active products only
- **Get All Products (Combined Filters)**: Use multiple filters together
- **Get All Products (Sort by Price)**: Price-based sorting
- **Get All Products (Sort by Name)**: Alphabetical sorting

## Environment Variables

### Local Environment (`local.postman_environment.json`)

| Variable | Description | Default Value |
|----------|-------------|---------------|
| `base_url` | API base URL | `http://localhost:3000/api/v1` |
| `access_token` | JWT access token | Auto-saved on login |
| `refresh_token` | JWT refresh token | Auto-saved on login |
| `user_id` | Current user ID | Auto-saved |
| `product_id` | Last created product ID | Auto-saved |
| `address_id` | Last created address ID | Auto-saved |

### Production Environment (`production.postman_environment.json`)

Same variables as local, but with production URL:
- `base_url`: `https://api.optiluxbd.com/api/v1`

## Product Filtering Guide

The Product API supports comprehensive filtering and search capabilities:

### Search (Fuzzy Search)
```
GET /products?search=laptop
```
Searches across: name, description, SKU, category, brand

### Category Filter
```
GET /products?category=Electronics
```
Exact match filter for product category

### Brand Filter
```
GET /products?brand=TechBrand
```
Exact match filter for product brand

### Price Range
```
GET /products?minPrice=500&maxPrice=2000
```
Filter products within price range (inclusive)

### Stock Status
```
GET /products?inStock=true
```
Filter products with `quantity > 0`

### Active Status
```
GET /products?isActive=true
```
Filter by product active status

### Combined Filters
```
GET /products?search=laptop&category=Electronics&minPrice=500&maxPrice=2000&inStock=true&isActive=true
```
Use multiple filters together for precise results

### Sorting
```
GET /products?sortBy=price&sort=asc
GET /products?sortBy=name&sort=desc
```

**Available Sort Fields:**
- `id`, `name`, `price`, `quantity`, `category`, `brand`, `sku`, `created_at`, `updated_at`

**Sort Orders:**
- `asc`: Ascending (A-Z, 0-9)
- `desc`: Descending (Z-A, 9-0)

### Pagination
```
GET /products?page=1&limit=20
```
- `page`: Page number (default: 1, minimum: 1)
- `limit`: Items per page (default: 10, minimum: 1, maximum: 100)

## Request Examples

### Example 1: Create a Product

**Request:**
```http
POST /api/v1/products
Authorization: Bearer {{access_token}}
Content-Type: application/json

{
  "name": "Premium Laptop",
  "description": "High-performance laptop for professionals",
  "sku": "LAP-001",
  "price": 1299.99,
  "quantity": 50,
  "category": "Electronics",
  "brand": "TechBrand",
  "imageUrl": "https://example.com/images/laptop.jpg",
  "isActive": true
}
```

**Response:**
```json
{
  "success": true,
  "message": "Product created successfully",
  "data": {
    "id": 1,
    "name": "Premium Laptop",
    "sku": "LAP-001",
    "price": 1299.99,
    "quantity": 50,
    "category": "Electronics",
    "brand": "TechBrand",
    "isActive": true,
    "created_at": "2025-11-03T10:00:00Z",
    "updated_at": "2025-11-03T10:00:00Z"
  }
}
```

### Example 2: Search Products with Filters

**Request:**
```http
GET /api/v1/products?search=laptop&category=Electronics&minPrice=1000&maxPrice=1500&inStock=true&isActive=true&sortBy=price&sort=asc&page=1&limit=10
Authorization: Bearer {{access_token}}
```

**Response:**
```json
{
  "success": true,
  "message": "Products retrieved successfully",
  "data": [
    {
      "id": 1,
      "name": "Premium Laptop",
      "sku": "LAP-001",
      "price": 1299.99,
      "quantity": 50,
      "category": "Electronics",
      "brand": "TechBrand"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 1,
    "totalPages": 1,
    "hasNext": false,
    "hasPrev": false
  }
}
```

### Example 3: Update Product (Partial)

**Request:**
```http
PUT /api/v1/products/1
Authorization: Bearer {{access_token}}
Content-Type: application/json

{
  "price": 1199.99,
  "quantity": 75
}
```

**Response:**
```json
{
  "success": true,
  "message": "Product updated successfully",
  "data": {
    "id": 1,
    "name": "Premium Laptop",
    "price": 1199.99,
    "quantity": 75,
    "updated_at": "2025-11-03T11:00:00Z"
  }
}
```

## Auto-Save Features

The collection includes automatic variable saving through test scripts:

### Login Request
Automatically saves:
- `access_token`
- `refresh_token`
- `user_id`

### Create Product Request
Automatically saves:
- `product_id`

### Create Address Request
Automatically saves:
- `address_id`

## Testing Workflow

### Basic Testing Flow

1. **Health Check**
   - Verify API is running
   
2. **Authentication**
   - Register or Login
   - Token is auto-saved
   
3. **User Management** (Optional, Admin only)
   - Create/manage users
   
4. **Product Management**
   - Create products
   - Search and filter
   - Update products
   - Delete products
   
5. **Address Management**
   - Create addresses
   - Manage addresses

### Product Testing Flow

1. **Create Product** - Creates a new product, saves `product_id`
2. **Get All Products (Basic)** - Verify product appears in list
3. **Get All Products (With Search)** - Test search functionality
4. **Get All Products (With Filters)** - Test various filters
5. **Get Product by ID** - Verify product details
6. **Update Product** - Modify product information
7. **Delete Product** - Remove product

## Tips & Best Practices

### 🎯 Use Environment Variables
- Switch between local/production easily
- Tokens and IDs are auto-managed
- No manual token copying needed

### 📁 Organize Tests
- Use folders to group related tests
- Run entire folders for regression testing
- Use Collection Runner for automated tests

### 🔍 Use Filters Effectively
- Start with broad filters, then narrow down
- Combine multiple filters for precise results
- Use search for fuzzy matching

### 💾 Test Auto-Save
- Check the environment variables after running requests
- Verify tokens are saved correctly
- Use saved IDs in subsequent requests

### 📊 Monitor Pagination
- Check `pagination` object in responses
- Use `hasNext`/`hasPrev` for navigation
- Adjust `limit` based on needs

## Common Query Parameters

| Parameter | Type | Description | Default | Example |
|-----------|------|-------------|---------|---------|
| `page` | number | Page number | 1 | `page=2` |
| `limit` | number | Items per page (1-100) | 10 | `limit=20` |
| `sort` | string | Sort order (asc/desc) | desc | `sort=asc` |
| `sortBy` | string | Field to sort by | created_at | `sortBy=price` |
| `search` | string | Search term | - | `search=laptop` |

## 🆕 Team Allocations & Contact Tracking

**New in v1.3.0!** Complete workflow for managing team-based customer assignments.

### Quick Start
See `QUICKSTART_ALLOCATIONS.md` for a 2-minute setup guide.

### Collection Features
- **Admin Allocations**: Assign customers to Team Leaders with date ranges
- **Team Distribution**: Leaders distribute customers among their agents
- **Contact Tracking**: Log customer interactions with outcomes
- **Auto-Draft**: Customers automatically move to DRAFT after 2 cancellations
- **Reports**: Leader and admin team performance reports
- **Order Enforcement**: Agents can only create orders for assigned customers
- **Dataset Management**: Automatic archival when reassigning new datasets

### Pre-configured Scenarios
1. **50 customers** - Quick test scenario
2. **500 customers** - Medium-scale team
3. **1600 customers** - Full database allocation
4. **Agent distribution** - Split customers among team members
5. **Cancel tracking** - Demonstrates auto-draft feature
6. **Dataset reassignment** - Shows automatic revocation

### Documentation
- **Full Guide**: `README_ALLOCATIONS.md` - Comprehensive documentation with examples
- **Quick Start**: `QUICKSTART_ALLOCATIONS.md` - Get started in 2 minutes
- **Helper Script**: `scripts/generate-customer-ids.js` - Generate customer ID arrays

### Example Workflow
```bash
1. Admin: POST /allocations/leader (assign 50 customers to Team Leader #2)
2. Leader: POST /allocations/leader/distribute (give 10 customers to Agent #5)
3. Agent: POST /contacts/log (log contact with customer)
4. Agent: POST /orders (create order for assigned customer)
5. Leader: GET /allocations/leader/reports (view team performance)
```

## Troubleshooting

### Issue: "Unauthorized" Error
**Solution:** Ensure you've logged in and the `access_token` is set in environment variables.

### Issue: Token Expired
**Solution:** Use the **Refresh Token** endpoint to get a new access token.

### Issue: "Product not found"
**Solution:** Verify the `product_id` environment variable is set correctly. Run **Get All Products** to see available IDs.

### Issue: Environment not loaded
**Solution:** Check that the correct environment is selected in the top-right dropdown.

### Issue: Filters not working
**Solution:** Ensure query parameters are properly formatted and URL-encoded.

### Issue: "Customer is not assigned to you under an active dataset"
**Solution:** Team Leader must first distribute the customer to the agent via POST /allocations/leader/distribute.

### Issue: "No active dataset found for leader"
**Solution:** Admin must create a leader batch first via POST /allocations/leader.

## Support

For issues or questions:
- Check the API documentation
- Review the request examples in this README
- Contact the development team

## Version History

- **v1.3.0** (2025-11-13) 🆕
  - Added **Team Allocations & Contact Tracking** collection (`allocations-contacts.postman_collection.json`)
  - Admin assigns customers to Team Leaders with dataset management
  - Team Leaders distribute customers to agents
  - Contact outcome tracking (CONTACTED, NO_ORDER, ORDER_PLACED, CANCELLED)
  - Auto-draft after 2 cancellations feature
  - Leader and Admin reports (total assigned, ordered, cancelled, draft)
  - Dataset revocation when reassigning new customers
  - Examples for 50, 500, and 1600 customer allocations
  - Helper script for generating customer ID arrays
  - Comprehensive documentation (README_ALLOCATIONS.md, QUICKSTART_ALLOCATIONS.md)

- **v1.2.0** (2025-11-11)
  - Added **Sales & Commissions** collection (`sales-commissions.postman_collection.json`)
  - Complete sales creation with automatic commission calculation
  - Comprehensive commission reporting (Monthly, YTD, Date Range)
  - Agent and Admin permission-based views
  - RBAC testing for sales and commission endpoints
  
- **v1.1.0** (2025-11-10)
  - Added **Customer Management** collection
  - RBAC collections for roles and permissions
  
- **v1.0.0** (2025-11-03)
  - Initial collection with Health, Auth, User, Address, and Product endpoints
  - Comprehensive product filtering and search
  - Auto-save functionality for tokens and IDs
  - Environment configurations for local and production

---

**Happy Testing! 🚀**
