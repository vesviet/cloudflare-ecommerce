import { describe, it, expect, vi } from 'vitest';

// Mock Stripe
vi.mock('stripe', () => {
  return {
    default: class MockStripe {
      "checkout" = {
        sessions: {
          create: vi.fn().mockResolvedValue({
            id: 'cs_test_123',
            url: 'https://checkout.stripe.com/pay/cs_test_123'
          })
        }
      }
    }
  };
});

// Mock core-services PaymentService
vi.mock('@ecommerce/core-services', () => {
  return {
    InventoryService: {
      validateAndReserveInventory: vi.fn().mockResolvedValue({ validItems: [{ variation_id: '550e8400-e29b-41d4-a716-446655440000', quantity: 2, price: 1000 }], subTotal: 2000 }),
      getSoftLockQueries: vi.fn().mockReturnValue([]),
      getReleaseSoftLockQueries: vi.fn().mockReturnValue([]),
    },
    PaymentService: {
      calculatePricing: vi.fn().mockResolvedValue({ discountAmount: 0, appliedCouponId: null, shippingFeeCents: 999, totalAmountCents: 2999 }),
      createStripeSession: vi.fn().mockResolvedValue({
        id: 'cs_test_123',
        url: 'https://checkout.stripe.com/pay/cs_test_123'
      })
    },
    OrderService: {
      getCreateOrderQueries: vi.fn().mockReturnValue([]),
      getUpdateCustomerAttributionQueries: vi.fn().mockReturnValue([]),
      processCheckout: vi.fn().mockResolvedValue({ success: true }),
      cancelOrderAndRestock: vi.fn().mockResolvedValue(true),
    },
    FlashSaleService: {
      getActiveFlashPricing: vi.fn().mockResolvedValue(new Map()),
    },
    PriceResolutionService: {
      resolveEffectivePrices: vi.fn().mockResolvedValue(new Map([
        ['var-1', { basePrice: 250000, salePrice: null, effectivePrice: 250000, source: 'base_list' }]
      ])),
    },
  };
});

// Mock Database Module
const idemStore = new Map<string, any>()
const settingsStore = new Map<string, any>([['checkout-v2', { value: 'true', type: 'boolean' }]])

const { mockVerifyJWT } = vi.hoisted(() => ({
  mockVerifyJWT: vi.fn(),
}));

vi.mock('@ecommerce/database', () => {
  return {
    signJWT: vi.fn().mockResolvedValue('signed_order_token'),
    verifyJWT: mockVerifyJWT,
    schema: {
      products: { id: 'products' },
      inventoryReservations: { id: 'inventoryReservations', order_id: 'order_id' },
      orders: { id: 'orders' },
      orderItems: { id: 'orderItems' },
      customers: { id: 'customers', id_col: 'id', status: 'status', token_version: 'token_version', deleted_at: 'deleted_at' },
      customerAddresses: { id: 'customerAddresses', customer_id: 'customer_id' },
      settings: { id: 'settings', key: 'key', value: 'value', type: 'type' },
      checkoutIdempotency: { key: 'key', status: 'status', response_json: 'response_json', expires_at: 'expires_at', order_id: 'order_id' },
      idempotencyKeys: { id: 'id', status: 'status' },
      priceListItems: { product_id: 'product_id', price: 'price', price_list_id: 'price_list_id' },
      priceLists: { id: 'id', type: 'type' },
    },
    createDb: vi.fn().mockImplementation(() => {
      let currentTableKey: string | null = null
      return {
        select: vi.fn().mockImplementation(() => ({
          from: vi.fn().mockImplementation((_tbl: any) => {
            currentTableKey = _tbl?.id || _tbl?.key || _tbl?.product_id || null
            const fromChain: any = {
              innerJoin: vi.fn().mockImplementation((_joinTbl: any) => {
                if (_joinTbl?.type === 'type') currentTableKey = 'base_price_list'
                return fromChain
              }),
              where: vi.fn().mockImplementation((_cond: any) => {
                if (currentTableKey === 'base_price_list') {
                  return {
                    get: vi.fn().mockResolvedValue(null),
                    all: vi.fn().mockResolvedValue([
                      { product_id: 'var-1', price: 250000 }
                    ]),
                  }
                }
                if (currentTableKey === 'key') {
                  return {
                    get: vi.fn().mockImplementation(async () => idemStore.get('idem_record') || null),
                    all: vi.fn().mockResolvedValue([]),
                    limit: vi.fn().mockImplementation(() => Promise.resolve(idemStore.get('idem_record') ? [idemStore.get('idem_record')] : [])),
                  }
                }

                if (currentTableKey === 'settings') {
                  return {
                    get: vi.fn().mockImplementation(async () => {
                      const raw = settingsStore.get((_cond?.$value || _cond))
                      return raw ? { value: raw.value, type: raw.type } : undefined
                    }),
                    all: vi.fn().mockResolvedValue([]),
                    limit: vi.fn().mockImplementation((_n: number) => {
                      const raw = settingsStore.get((_cond?.$value || _cond))
                      return Promise.resolve(raw ? [{ value: raw.value, type: raw.type }] : [])
                    }),
                  }
                }

                return {
                  get: vi.fn().mockResolvedValue({ id: 'cust_1' }),
                  all: vi.fn().mockResolvedValue([
                    { id: '550e8400-e29b-41d4-a716-446655440000', parent_id: 'prod_1', stock_quantity: 5, is_purchasable: 1, regular_price: 1000 }
                  ]),
                  limit: vi.fn().mockImplementation((_n: number) =>
                    Promise.resolve([
                      { id: '550e8400-e29b-41d4-a716-446655440000', parent_id: 'prod_1', stock_quantity: 5, is_purchasable: 1, regular_price: 1000 }
                    ])
                  ),
                }
              }),
              get: vi.fn().mockResolvedValue({ id: 'cust_1' }),
              all: vi.fn().mockResolvedValue([]),
            }
            return fromChain
          })
        })),
        insert: vi.fn().mockImplementation((_tbl: any) => {
          currentTableKey = _tbl?.key || _tbl?.id || null
          return {
            values: vi.fn().mockImplementation((vals: any) => {
              if (currentTableKey === 'key') {
                const existing = idemStore.get('idem_record')
                if (existing) {
                  return {
                    onConflictDoNothing: vi.fn().mockResolvedValue({ changes: 0, meta: { changes: 0 } })
                  }
                }
                idemStore.set('idem_record', { ...vals, status: 'processing' })
                return {
                  onConflictDoNothing: vi.fn().mockResolvedValue({ changes: 1, meta: { changes: 1 } })
                }
              }
              return Promise.resolve({ success: true })
            })
          }
        }),
        update: vi.fn().mockImplementation(() => ({
          set: vi.fn().mockImplementation((setVals: any) => ({
            where: vi.fn().mockImplementation(async () => {
              if (currentTableKey === 'key') {
                const existing = idemStore.get('idem_record') || {}
                idemStore.set('idem_record', { ...existing, ...setVals })
                return { changes: 1, meta: { changes: 1 } }
              }
              return { success: true }
            })
          }))
        })),
        delete: vi.fn().mockImplementation(() => ({
          where: vi.fn().mockImplementation(async () => {
            if (currentTableKey === 'key') {
              idemStore.delete('idem_record')
            }
            return { success: true }
          })
        })),
        batch: vi.fn().mockResolvedValue([{ success: true }]),
      }
    })
  }
});

// Mock drizzle-orm
vi.mock('drizzle-orm', () => ({
  eq: vi.fn(),
  sql: Object.assign(vi.fn(), { join: vi.fn() }),
  inArray: vi.fn(),
  and: vi.fn(),
  or: vi.fn(),
  lt: vi.fn(),
}));

import checkout from '../checkout';
import { OrderService, PaymentService } from '@ecommerce/core-services';

describe('Checkout API Unit Tests', () => {
  const mockEnv = {
    DB: {} as any,
    CACHE_KV: {
      get: vi.fn().mockResolvedValue(null),
      put: vi.fn().mockResolvedValue(null)
    } as any,
    STRIPE_SECRET_KEY: 'sk_test_mock',
    JWT_SECRET: 'test_secret',
    STOREFRONT_URL: 'http://localhost:3000'
  };

  it('P0: Happy path with stripe returns 200 and checkout URL', async () => {
    const res = await checkout.request('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'test@example.com',
        payment_method: 'stripe',
        items: [{ variation_id: '550e8400-e29b-41d4-a716-446655440000', quantity: 2 }]
      })
    }, mockEnv);

    expect(res.status).toBe(200);
    const data = await res.json() as any;
    expect(data.success).toBe(true);
    expect(data.order_id).toBeDefined();
    expect(data.payment_method).toBe('stripe');
    expect(data.checkout_url).toBe('https://checkout.stripe.com/pay/cs_test_123');
  });

  it('P0: Default COD checkout finalizes synchronously without calling Stripe', async () => {
    const res = await checkout.request('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'cod@example.com',
        items: [{ variation_id: '550e8400-e29b-41d4-a716-446655440000', quantity: 1 }]
      })
    }, mockEnv);

    expect(res.status).toBe(200);
    const data = await res.json() as any;
    expect(data.success).toBe(true);
    expect(data.payment_method).toBe('cod');
    expect(data.order_status).toBe('confirmed');
    expect(data.checkout_url).toBeUndefined();
  });

  it('P0: Bank transfer checkout returns pending status and VND reference without calling Stripe', async () => {
    const res = await checkout.request('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'bank@example.com',
        payment_method: 'bank_transfer',
        items: [{ variation_id: '550e8400-e29b-41d4-a716-446655440000', quantity: 1 }]
      })
    }, mockEnv);

    expect(res.status).toBe(200);
    const data = await res.json() as any;
    expect(data.success).toBe(true);
    expect(data.payment_method).toBe('bank_transfer');
    expect(data.order_status).toBe('pending');
    expect(data.bank_transfer?.currency).toBe('VND');
    expect(data.bank_transfer?.reference).toBeTruthy();
    expect(data.checkout_url).toBeUndefined();
  });

  it('P0: Rejects empty cart', async () => {
    const res = await checkout.request('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'test@example.com', items: [] })
    }, mockEnv);
    expect(res.status).toBe(400);
  });

  it('P0: Rejects guest checkout without email', async () => {
    const res = await checkout.request('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: [{ variation_id: '550e8400-e29b-41d4-a716-446655440000', quantity: 1 }] })
    }, mockEnv);
    expect(res.status).toBe(400);
  });

  it('P0: Returns cached response when repeating checkout with identical Idempotency-Key', async () => {
    const idempotencyKey = 'idem_key_unit_test_001';

    const firstRes = await checkout.request('/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify({
        email: 'test@example.com',
        payment_method: 'stripe',
        items: [{ variation_id: '550e8400-e29b-41d4-a716-446655440000', quantity: 2 }]
      })
    }, mockEnv);

    expect(firstRes.status).toBe(200);
    const firstData = await firstRes.json() as any;
    expect(firstData.success).toBe(true);
    expect(firstData.order_id).toBeDefined();

    const secondRes = await checkout.request('/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify({
        email: 'test@example.com',
        payment_method: 'stripe',
        items: [{ variation_id: '550e8400-e29b-41d4-a716-446655440000', quantity: 2 }]
      })
    }, mockEnv);

    expect(secondRes.status).toBe(200);
    const secondData = await secondRes.json() as any;
    expect(secondData.success).toBe(true);
    expect(secondData.order_id).toBe(firstData.order_id);
    expect(secondData.checkout_url).toBe(firstData.checkout_url);
  });

  it('P1: Fallback to Flat Rate when Carrier API and Tax API timeout', async () => {
    // Mock fetch to simulate timeout
    const fetchSpy = vi.spyOn(global, 'fetch').mockImplementation(async () => {
      return new Promise((resolve, reject) => {
        setTimeout(() => reject(new Error('Timeout')), 100); // Fast fail for test, but simulates catch block
      });
    });

    const res = await checkout.request('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'test@example.com',
        items: [{ variation_id: '550e8400-e29b-41d4-a716-446655440000', quantity: 2 }],
        address: { zipcode: '90210' }
      })
    }, mockEnv);

    expect(res.status).toBe(200);
    const data = await res.json() as any;
    expect(data.success).toBe(true);

    fetchSpy.mockRestore();
  });

  it('GET /shipping-estimate returns 0 VND free shipping across postcodes', async () => {
    const resZone7 = await checkout.request('/shipping-estimate?postcode=700000', { method: 'GET' }, mockEnv);
    expect(resZone7.status).toBe(200);
    const dataZone7 = await resZone7.json() as any;
    expect(dataZone7.success).toBe(true);
    expect(dataZone7.shipping_fee_cents).toBe(0);
    expect(dataZone7.shipping_fee_display).not.toContain('$');
    expect(dataZone7.shipping_fee_display).toContain('₫');
    expect(dataZone7.zone).toBe('free-shipping');

    const resDefault = await checkout.request('/shipping-estimate?postcode=100000', { method: 'GET' }, mockEnv);
    expect(resDefault.status).toBe(200);
    const dataDefault = await resDefault.json() as any;
    expect(dataDefault.success).toBe(true);
    expect(dataDefault.shipping_fee_cents).toBe(0);
    expect(dataDefault.shipping_fee_display).not.toContain('$');
    expect(dataDefault.shipping_fee_display).toContain('₫');
    expect(dataDefault.zone).toBe('free-shipping');
  });

  it('Task 3: POST / accepts items with `id` property as variation identifier', async () => {
    const res = await checkout.request('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'test@example.com',
        items: [{ id: '550e8400-e29b-41d4-a716-446655440000', quantity: 1 }]
      })
    }, mockEnv);

    expect(res.status).toBe(200);
    const data = await res.json() as any;
    expect(data.success).toBe(true);
    expect(data.order_id).toBeDefined();
  });

  it('Security: Ignores spoofed customer_id in request body when unauthenticated (IDOR prevention)', async () => {
    vi.clearAllMocks();
    const res = await checkout.request('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer_id: '99999999-e29b-41d4-a716-446655440000',
        email: 'attacker@example.com',
        redeem_points: 50000,
        items: [{ variation_id: '550e8400-e29b-41d4-a716-446655440000', quantity: 1 }]
      })
    }, mockEnv);

    expect(res.status).toBe(200);
    expect(PaymentService.calculatePricing).toHaveBeenCalledWith(
      expect.anything(),
      expect.any(Number),
      undefined,
      undefined,
      0,
      0,
      expect.any(Array),
      undefined,
      'attacker@example.com'
    );
    expect(OrderService.processCheckout).toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      expect.objectContaining({
        customerId: undefined,
        email: 'attacker@example.com',
      })
    );
  });

  it('Auth: Binds customer_id from aura_token cookie, forwards redeem_points and B2B billing fields', async () => {
    vi.clearAllMocks();
    mockVerifyJWT.mockResolvedValue({ customer_id: 'cust_1', scope: 'customer', tv: 0 });
    const res = await checkout.request('/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: 'aura_token=valid_jwt',
      },
      body: JSON.stringify({
        customer_id: '99999999-e29b-41d4-a716-446655440000',
        email: 'member@example.com',
        redeem_points: 10000,
        is_b2b: true,
        b2b_company: 'Cong ty TNHH Sober',
        b2b_vat_id: '0312345678',
        items: [{ variation_id: '550e8400-e29b-41d4-a716-446655440000', quantity: 1 }]
      })
    }, mockEnv);

    expect(res.status).toBe(200);
    expect(PaymentService.calculatePricing).toHaveBeenCalledWith(
      expect.anything(),
      expect.any(Number),
      'cust_1',
      undefined,
      0,
      10000,
      expect.any(Array),
      undefined,
      'member@example.com'
    );
    expect(OrderService.processCheckout).toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      expect.objectContaining({
        customerId: 'cust_1',
        shippingAddressJson: undefined,
        billingAddressJson: {
          is_b2b: true,
          company_name: 'Cong ty TNHH Sober',
          vat_id: '0312345678',
        },
      })
    );
  });

  it('Security: Fails closed (503) in production when TURNSTILE_SECRET_KEY is missing', async () => {
    const res = await checkout.request('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'prod@example.com',
        items: [{ variation_id: '550e8400-e29b-41d4-a716-446655440000', quantity: 1 }]
      })
    }, { ...mockEnv, ENVIRONMENT: 'production', TURNSTILE_SECRET_KEY: undefined } as any);

    expect(res.status).toBe(503);
    const data = await res.json() as any;
    expect(data.success).toBe(false);
  });

  it('Pricing: /validate-prices delegates to PriceResolutionService.resolveEffectivePrices', async () => {
    const { PriceResolutionService } = await import('@ecommerce/core-services');
    vi.clearAllMocks();
    const res = await checkout.request('/validate-prices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [{ id: 'var-1', product_id: 'prod-1' }]
      })
    }, mockEnv);

    expect(res.status).toBe(200);
    const data = await res.json() as any;
    expect(data.success).toBe(true);
    expect(data.updates).toEqual([{ id: 'var-1', price: 250000, changed: false }]);
    expect(PriceResolutionService.resolveEffectivePrices).toHaveBeenCalledWith(expect.anything(), ['var-1', 'prod-1']);
  });
});
