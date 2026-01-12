# Validation System Documentation

This directory contains a comprehensive Joi-based validation system for all API endpoints. The validation system is organized by entity and provides consistent error handling across the application.

## Directory Structure

```
src/validations/
├── addon.validation.ts           # Addon-related validations
├── address.validation.ts         # Address-related validations
├── auth.validation.ts            # Authentication validations
├── booking.validation.ts         # Booking-related validations
├── booking-job.validation.ts     # Booking job validations
├── common.validation.ts          # Reusable common validations
├── discount.validation.ts        # Discount-related validations
├── service.validation.ts         # Service-related validations
├── user.validation.ts            # User-related validations
├── zone-surcharge.validation.ts  # Zone surcharge validations
├── validation.middleware.ts      # Validation middleware functions
├── index.ts                      # Exports all validations
└── README.md                     # This documentation
```

## Features

### 🔧 **Comprehensive Validation**
- **Field Validation**: Type checking, length limits, format validation
- **Business Logic**: Custom validation rules for business requirements
- **Sanitization**: Automatic data cleaning and type conversion
- **Error Handling**: Detailed error messages with field-specific feedback

### 🔧 **Validation Types**
- **Body Validation**: Request payload validation
- **Parameter Validation**: URL parameter validation
- **Query Validation**: Query string parameter validation
- **File Validation**: File upload validation
- **Combined Validation**: Multiple validation targets in one middleware

### 🔧 **Security Features**
- **Input Sanitization**: XSS prevention and data cleaning
- **Rate Limiting**: Request frequency validation
- **File Type Validation**: Secure file upload handling
- **HTML Sanitization**: Safe HTML content processing

## Usage Examples

### Basic Usage

```typescript
import { Router } from 'express';
import { validateRequest, createAddonSchema, addonIdSchema } from '../validations';

const router = Router();

// Validate request body
router.post('/addons', 
  validateRequest({ body: createAddonSchema }),
  addonController.createAddon
);

// Validate URL parameters
router.get('/addons/:id', 
  validateRequest({ params: addonIdSchema }),
  addonController.getAddonById
);

// Combined validation
router.put('/addons/:id', 
  validateRequest({
    params: addonIdSchema,
    body: updateAddonSchema
  }),
  addonController.updateAddon
);
```

### Individual Validation Middleware

```typescript
import { validateBody, validateParams, validateQuery } from '../validations';

// Individual validation functions
router.post('/addons', validateBody(createAddonSchema), addonController.createAddon);
router.get('/addons/:id', validateParams(addonIdSchema), addonController.getAddonById);
router.get('/addons', validateQuery(addonQuerySchema), addonController.getAllAddons);
```

### File Upload Validation

```typescript
import { validateFile } from '../validations';

router.post('/upload', 
  validateFile(['image/jpeg', 'image/png'], 5 * 1024 * 1024), // 5MB limit
  uploadController.uploadImage
);
```

### Custom Validation

```typescript
import { createCustomValidator } from '../validations';

const customEmailValidator = createCustomValidator(
  (email) => email.endsWith('@company.com'),
  'Email must be from company domain'
);

const schema = Joi.object({
  email: customEmailValidator.required()
});
```

## Available Validation Schemas

### Addon Validations
- `createAddonSchema` - Create new addon
- `updateAddonSchema` - Update existing addon
- `addonIdSchema` - Addon ID parameter
- `addonSlugSchema` - Addon slug parameter

### Address Validations
- `createAddressSchema` - Create new address
- `updateAddressSchema` - Update existing address
- `addressIdSchema` - Address ID parameter
- `userAddressesSchema` - User addresses query

### Authentication Validations
- `registerSchema` - User registration
- `loginSchema` - User login
- `forgotPasswordSchema` - Password reset request
- `resetPasswordSchema` - Password reset
- `refreshTokenSchema` - Token refresh

### Booking Validations
- `createBookingSchema` - Create new booking
- `updateBookingSchema` - Update existing booking
- `bookingIdSchema` - Booking ID parameter
- `bookingFiltersSchema` - Booking filters query

### Service Validations
- `createServiceSchema` - Create new service
- `updateServiceSchema` - Update existing service
- `serviceIdSchema` - Service ID parameter
- `serviceSlugSchema` - Service slug parameter
- `addServiceAddonSchema` - Add addon to service
- `addServiceMoodOptionSchema` - Add mood option to service
- `addServiceScentOptionSchema` - Add scent option to service

### User Validations
- `createUserSchema` - Create new user
- `updateUserSchema` - Update existing user
- `changePasswordSchema` - Change password
- `userIdSchema` - User ID parameter
- `userQuerySchema` - User query filters

### Common Validations
- `paginationSchema` - Pagination parameters
- `dateRangeSchema` - Date range queries
- `searchSchema` - Search parameters
- `activeStatusSchema` - Active status filter
- `idParamSchema` - Generic ID parameter
- `slugParamSchema` - Generic slug parameter

## Error Response Format

All validation errors return a consistent format:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "email",
      "message": "Email must be a valid email address",
      "value": "invalid-email"
    },
    {
      "field": "password",
      "message": "Password must be at least 8 characters long",
      "value": "123"
    }
  ]
}
```

## Migration from Old Validation System

### Before (Old System)
```typescript
import { validateRequest } from '../middlewares/validationMiddleware';
import Joi from 'joi';

const schema = Joi.object({
  name: Joi.string().required()
});

router.post('/addons', validateRequest(schema), controller.create);
```

### After (New System)
```typescript
import { validateRequest, createAddonSchema } from '../validations';

router.post('/addons', 
  validateRequest({ body: createAddonSchema }), 
  controller.create
);
```

## Best Practices

### 1. **Use Specific Schemas**
```typescript
// ✅ Good - Use specific schema
validateRequest({ body: createAddonSchema })

// ❌ Bad - Generic validation
validateRequest({ body: Joi.object({ name: Joi.string() }) })
```

### 2. **Combine Validations**
```typescript
// ✅ Good - Validate multiple targets
validateRequest({
  params: addonIdSchema,
  body: updateAddonSchema,
  query: paginationSchema
})
```

### 3. **Handle File Uploads**
```typescript
// ✅ Good - Validate file uploads
router.post('/upload',
  validateFile(['image/jpeg', 'image/png'], 5 * 1024 * 1024),
  validateRequest({ body: uploadMetadataSchema }),
  controller.upload
);
```

### 4. **Use Common Schemas**
```typescript
// ✅ Good - Reuse common validations
import { paginationSchema, searchSchema } from '../validations';

const listUsersSchema = paginationSchema.concat(searchSchema);
```

## Security Considerations

1. **Input Sanitization**: All inputs are automatically sanitized
2. **XSS Prevention**: HTML content is sanitized
3. **File Validation**: File types and sizes are validated
4. **Rate Limiting**: Built-in rate limiting validation
5. **Data Type Conversion**: Safe type conversion with validation

## Performance

- **Schema Caching**: Joi schemas are compiled once and reused
- **Early Termination**: Validation stops at first error (configurable)
- **Memory Efficient**: Minimal memory footprint
- **Fast Validation**: Optimized for high-throughput APIs

## Testing

```typescript
import { createAddonSchema } from '../validations';

describe('Addon Validation', () => {
  it('should validate valid addon data', () => {
    const validData = {
      name: 'Test Addon',
      slug: 'test-addon',
      price_type: 'FIXED',
      amount: 10.99,
      description: 'Test description'
    };

    const { error } = createAddonSchema.validate(validData);
    expect(error).toBeUndefined();
  });

  it('should reject invalid addon data', () => {
    const invalidData = {
      name: '', // Too short
      price_type: 'INVALID', // Invalid enum
      amount: -5 // Negative amount
    };

    const { error } = createAddonSchema.validate(invalidData);
    expect(error).toBeDefined();
    expect(error.details).toHaveLength(3);
  });
});
```

## Contributing

When adding new validation schemas:

1. **Follow Naming Convention**: `{action}{Entity}Schema` (e.g., `createAddonSchema`)
2. **Add Comprehensive Messages**: Provide clear, actionable error messages
3. **Include Documentation**: Document new schemas in this README
4. **Write Tests**: Add unit tests for new validation schemas
5. **Update Index**: Export new schemas in `index.ts`

## Troubleshooting

### Common Issues

1. **Schema Not Found**: Ensure schema is exported in `index.ts`
2. **Validation Not Working**: Check middleware order in routes
3. **Type Errors**: Ensure TypeScript types match Joi schemas
4. **Performance Issues**: Use schema caching for frequently used validations

### Debug Mode

Enable debug mode to see detailed validation information:

```typescript
const { error, value } = schema.validate(data, { debug: true });
```