# Migration Guide: From Old to New Validation System

This guide helps you migrate from the old validation system to the new comprehensive Joi validation system.

## Quick Migration Steps

### 1. Update Imports

**Before:**
```typescript
import { validateRequest } from '../middlewares/validationMiddleware';
import Joi from 'joi';
```

**After:**
```typescript
import { 
  validateRequest, 
  createAddonSchema, 
  updateAddonSchema,
  addonIdSchema 
} from '../validations';
```

### 2. Replace Inline Schemas

**Before:**
```typescript
const createSchema = Joi.object({
  name: Joi.string().required(),
  price: Joi.number().required()
});

router.post('/addons', validateRequest(createSchema), controller.create);
```

**After:**
```typescript
router.post('/addons', 
  validateRequest({ body: createAddonSchema }), 
  controller.create
);
```

### 3. Add Parameter Validation

**Before:**
```typescript
router.get('/addons/:id', controller.getById);
```

**After:**
```typescript
router.get('/addons/:id', 
  validateRequest({ params: addonIdSchema }), 
  controller.getById
);
```

### 4. Add Query Validation

**Before:**
```typescript
router.get('/addons', controller.getAll);
```

**After:**
```typescript
router.get('/addons', 
  validateRequest({ 
    query: paginationSchema.concat(activeStatusSchema) 
  }), 
  controller.getAll
);
```

## Entity-by-Entity Migration

### Addon Routes
```typescript
// OLD
import { validateRequest } from '../middlewares/validationMiddleware';

// NEW
import { 
  validateRequest,
  createAddonSchema,
  updateAddonSchema,
  addonIdSchema
} from '../validations';

// Apply to all addon routes
router.post('/', validateRequest({ body: createAddonSchema }), ...);
router.put('/:id', validateRequest({ params: addonIdSchema, body: updateAddonSchema }), ...);
```

### Address Routes
```typescript
import { 
  createAddressSchema,
  updateAddressSchema,
  addressIdSchema,
  userAddressesSchema
} from '../validations';
```

### Service Routes
```typescript
import { 
  createServiceSchema,
  updateServiceSchema,
  serviceIdSchema,
  serviceSlugSchema,
  addServiceAddonSchema
} from '../validations';
```

### Booking Routes
```typescript
import { 
  createBookingSchema,
  updateBookingSchema,
  bookingIdSchema,
  bookingFiltersSchema
} from '../validations';
```

### User Routes
```typescript
import { 
  createUserSchema,
  updateUserSchema,
  userIdSchema,
  changePasswordSchema
} from '../validations';
```

### Auth Routes
```typescript
import { 
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  refreshTokenSchema
} from '../validations';
```

## Complete Route File Example

```typescript
import { Router } from 'express';
import { AddonController } from '../controllers/addonController';
import { authMiddleware } from '../middlewares/authMiddleware';
import { 
  validateRequest,
  createAddonSchema,
  updateAddonSchema,
  addonIdSchema,
  addonSlugSchema,
  paginationSchema,
  activeStatusSchema
} from '../validations';

const router = Router();
const addonController = new AddonController();

// Create addon
router.post('/', 
  authMiddleware,
  validateRequest({ body: createAddonSchema }),
  addonController.createAddon.bind(addonController)
);

// Get all addons with pagination and filters
router.get('/', 
  validateRequest({ 
    query: paginationSchema.concat(activeStatusSchema) 
  }),
  addonController.getAllAddons.bind(addonController)
);

// Get addon by ID
router.get('/:id', 
  validateRequest({ params: addonIdSchema }),
  addonController.getAddonById.bind(addonController)
);

// Get addon by slug
router.get('/slug/:slug', 
  validateRequest({ params: addonSlugSchema }),
  addonController.getAddonBySlug.bind(addonController)
);

// Update addon
router.put('/:id', 
  authMiddleware,
  validateRequest({ 
    params: addonIdSchema, 
    body: updateAddonSchema 
  }),
  addonController.updateAddon.bind(addonController)
);

// Delete addon
router.delete('/:id', 
  authMiddleware,
  validateRequest({ params: addonIdSchema }),
  addonController.deleteAddon.bind(addonController)
);

export default router;
```

## Benefits After Migration

### 1. **Consistent Error Format**
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "name",
      "message": "Name must be at least 2 characters long",
      "value": "a"
    }
  ]
}
```

### 2. **Automatic Data Sanitization**
- Trims whitespace
- Converts types
- Removes unknown properties
- Sanitizes HTML content

### 3. **Better Security**
- XSS prevention
- Input sanitization
- File upload validation
- Rate limiting support

### 4. **Improved Developer Experience**
- TypeScript support
- Comprehensive error messages
- Reusable validation schemas
- Better testing capabilities

## Testing the Migration

### 1. **Unit Tests**
```typescript
import { createAddonSchema } from '../validations';

describe('Addon Validation', () => {
  it('should validate correct addon data', () => {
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
});
```

### 2. **Integration Tests**
```typescript
import request from 'supertest';
import app from '../app';

describe('POST /api/addons', () => {
  it('should return validation error for invalid data', async () => {
    const response = await request(app)
      .post('/api/addons')
      .send({ name: '' }) // Invalid data
      .expect(400);

    expect(response.body.success).toBe(false);
    expect(response.body.errors).toBeDefined();
  });
});
```

## Rollback Plan

If you need to rollback:

1. **Keep old validation middleware** (already marked as deprecated)
2. **Revert route imports** back to old system
3. **Remove new validation imports**

```typescript
// Rollback example
import { validateRequest } from '../middlewares/validationMiddleware';
import Joi from 'joi';

const oldSchema = Joi.object({
  name: Joi.string().required()
});

router.post('/addons', validateRequest(oldSchema), controller.create);
```

## Checklist

- [ ] Update all route files to use new validation system
- [ ] Test all endpoints with valid and invalid data
- [ ] Update API documentation with new error format
- [ ] Train team on new validation patterns
- [ ] Remove old validation schemas from codebase
- [ ] Update frontend to handle new error format

## Common Issues and Solutions

### Issue: Schema not found
**Solution:** Ensure schema is exported in `src/validations/index.ts`

### Issue: Validation not working
**Solution:** Check middleware order - validation should come before controller

### Issue: TypeScript errors
**Solution:** Ensure request types match validation schemas

### Issue: Performance degradation
**Solution:** Use schema caching for frequently used validations

## Support

For questions or issues during migration:
1. Check the validation README.md
2. Review example route files
3. Test with small changes first
4. Validate error responses match expected format