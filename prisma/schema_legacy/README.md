# Prisma Schema Structure

This directory contains the module-wise Prisma schema files.

## File Structure

- **`datasource.prisma`** - Database connection configuration
- **`generator.prisma`** - Prisma Client generator configuration
- **`enum.prisma`** - Shared enums (Role, UserStatus, etc.)
- **`user.prisma`** - User model and related definitions
- **`address.prisma`** - Address model
- **`refreshToken.prisma`** - RefreshToken model

## Adding New Models

When adding a new module, create a new `.prisma` file following the naming convention:
- Use camelCase: `modelName.prisma`
- Place models in separate files for better organization
- Import shared enums from `enum.prisma` as needed

## Example: Adding a New Model

1. Create `newModel.prisma` file
2. Define your model in the file
3. Reference relations using model names (Prisma will resolve them automatically)
4. Run `pnpm prisma generate` to regenerate the client

## Notes

- All files in this directory are automatically combined by Prisma
- The schema path is configured in `package.json` as `"./prisma/schema"`
- Relations between models across files work automatically
- Enums can be shared across multiple model files

