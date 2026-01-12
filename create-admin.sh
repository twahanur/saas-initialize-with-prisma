#!/bin/bash

# Production Admin User Creation Script
# This script creates a single admin user for production environments
ADMIN_EMAIL=thohanur143@gmail.com
ADMIN_PASSWORD=Password@123
ADMIN_NAME=Twahanur
ADMIN_PHONE=+8801708902648

echo "🔧 Production Admin User Creation"
echo "================================="

# Check if required environment variables are set
if [ -z "$ADMIN_EMAIL" ]; then
    echo "❌ Error: ADMIN_EMAIL environment variable is required"
    echo "   Example: export ADMIN_EMAIL='admin@yourcompany.com'"
    exit 1
fi

if [ -z "$ADMIN_PASSWORD" ]; then
    echo "❌ Error: ADMIN_PASSWORD environment variable is required"
    echo "   Example: export ADMIN_PASSWORD='YourSecurePassword123!'"
    exit 1
fi

echo "📧 Admin Email: $ADMIN_EMAIL"
echo "👤 Admin Name: ${ADMIN_NAME:-'System Administrator'}"
echo "📱 Admin Phone: ${ADMIN_PHONE:-'Not provided'}"
echo ""

# Confirm before proceeding
read -p "Do you want to create the admin user? (y/N): " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Operation cancelled."
    exit 0
fi

# Run the seeder
echo "🚀 Creating admin user..."
npx tsx prisma/seed/productionAdminSeed.ts

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Admin user creation completed successfully!"
    echo ""
    echo "🔐 You can now log in with:"
    echo "   Email: $ADMIN_EMAIL"
    echo "   Password: [the password you provided]"
else
    echo ""
    echo "❌ Admin user creation failed. Please check the logs above."
    exit 1
fi