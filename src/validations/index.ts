// Export all validation schemas for easy importing

// Common validations
export * from './common.validation';

// Validation middleware
export * from './validation.middleware';

// Note: Entity-specific validations (auth, user, address, product) 
// are now located in their respective module folders:
// - src/modules/auth/auth.validation.ts
// - src/modules/user/user.validation.ts
// - src/modules/address/address.validation.ts
// - src/modules/product/product.validation.ts