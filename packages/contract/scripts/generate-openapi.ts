import { OpenAPIRegistry, OpenApiGeneratorV3 } from '@asteasolutions/zod-to-openapi';
import { z } from '@hono/zod-openapi';
import * as fs from 'fs';
import * as path from 'path';

import {
  ProductSchema,
  CheckoutSchema,
  TrackOrderSchema,
  ErrorResponseSchema,
  CouponSchema,
  ReviewSchema,
  WishlistSchema,
  FulfillmentSchema,
  RMASchema,
} from '../src/index';

const registry = new OpenAPIRegistry();

registry.register('Product', ProductSchema);
registry.register('Checkout', CheckoutSchema);
registry.register('TrackOrder', TrackOrderSchema);
registry.register('ErrorResponse', ErrorResponseSchema);
registry.register('Coupon', CouponSchema);
registry.register('Review', ReviewSchema);
registry.register('Wishlist', WishlistSchema);
registry.register('Fulfillment', FulfillmentSchema);
registry.register('RMA', RMASchema);

registry.registerPath({
  method: 'get',
  path: '/api/products',
  description: 'List published products, optionally filtered by category slug with pagination.',
  summary: 'List products',
  request: {
    query: z.object({
      category: z.string().optional(),
      limit: z.coerce.number().int().min(1).max(100).optional(),
      offset: z.coerce.number().int().min(0).optional(),
    }),
  },
  responses: {
    200: {
      description: 'List of published products',
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean(),
            data: z.array(ProductSchema),
          }),
        },
      },
    },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/products/{slug}',
  description: 'Fetch a single published product and its variations by slug or ID.',
  summary: 'Get product detail',
  request: {
    params: z.object({
      slug: z.string(),
    }),
  },
  responses: {
    200: {
      description: 'Product detail',
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean(),
            data: ProductSchema,
          }),
        },
      },
    },
    404: {
      description: 'Product not found',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/categories',
  description: 'Retrieve the nested storefront category tree.',
  summary: 'List categories',
  responses: {
    200: {
      description: 'Category tree',
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean(),
            data: z.array(z.record(z.any())),
          }),
        },
      },
    },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/checkout',
  description: 'Validate inventory, calculate pricing/discounts, create order, and initialize payment session.',
  summary: 'Create checkout order',
  request: {
    body: {
      content: {
        'application/json': {
          schema: CheckoutSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Checkout initialized',
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean(),
            order_id: z.string(),
            payment_method: z.enum(['cod', 'bank_transfer', 'stripe']).optional(),
            order_status: z.string().optional(),
            checkout_url: z.string().nullable().optional(),
            order_token: z.string().optional(),
            bank_transfer: z.object({
              amount: z.number(),
              currency: z.string(),
              reference: z.string(),
            }).optional(),
          }),
        },
      },
    },
    400: {
      description: 'Validation or inventory failure',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/checkout/shipping-estimate',
  description: 'Estimate shipping fee in VND for a given destination postcode.',
  summary: 'Estimate shipping fee',
  request: {
    query: z.object({
      postcode: z.string().optional(),
    }),
  },
  responses: {
    200: {
      description: 'Shipping fee estimate',
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean(),
            shipping_fee_cents: z.number(),
            shipping_fee_display: z.string(),
            zone: z.string(),
          }),
        },
      },
    },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/orders/track',
  description: 'Look up sanitized order status and line items for a guest order by order_id and matching email.',
  summary: 'Track guest order',
  request: {
    body: {
      content: {
        'application/json': {
          schema: TrackOrderSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Order tracking details',
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean(),
            data: z.record(z.any()),
          }),
        },
      },
    },
    404: {
      description: 'Order not found',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/flash-sales/active',
  description: 'Retrieve the currently active flash sale campaign, countdown metadata, and discounted items.',
  summary: 'Get active flash sale',
  responses: {
    200: {
      description: 'Active flash sale or null',
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean(),
            data: z.record(z.any()).nullable(),
          }),
        },
      },
    },
  },
});

const generator = new OpenApiGeneratorV3(registry.definitions);

const document = generator.generateDocument({
  openapi: '3.0.0',
  info: {
    version: '1.0.0',
    title: 'TanhDev Commerce Public API',
    description: 'Public API specification for TanhDev Commerce (Storefront & Edge Services).',
  },
  servers: [{ url: 'https://api-shop.tanhdev.com' }],
});

const outputPath = path.resolve(__dirname, '../openapi.json');
fs.writeFileSync(outputPath, JSON.stringify(document, null, 2) + '\n', 'utf-8');

const tsOutputPath = path.resolve(__dirname, '../src/generated-openapi.ts');
fs.writeFileSync(
  tsOutputPath,
  `// Auto-generated by scripts/generate-openapi.ts — do not edit manually.\nexport const openApiDocument = ${JSON.stringify(document, null, 2)} as const;\n`,
  'utf-8'
);

console.log(`✅ OpenAPI Specification generated at ${outputPath}`);
