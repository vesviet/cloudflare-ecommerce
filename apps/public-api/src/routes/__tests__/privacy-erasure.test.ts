import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('cloudflare:workers', () => ({ DurableObject: class {} }));

const deletedTables: any[] = [];
const updatedTables: Array<{ table: any; values: any }> = [];

const mockGet = vi.fn();

const mockDb = {
  select: vi.fn(() => ({
    from: vi.fn(() => ({
      where: vi.fn(() => ({
        get: mockGet,
      })),
    })),
  })),
  update: vi.fn((table: any) => ({
    set: vi.fn((values: any) => {
      updatedTables.push({ table, values });
      return {
        where: vi.fn().mockResolvedValue({ success: true }),
      };
    }),
  })),
  delete: vi.fn((table: any) => {
    deletedTables.push(table);
    return {
      where: vi.fn().mockResolvedValue({ success: true }),
    };
  }),
};

vi.mock('@ecommerce/database', async (importOriginal) => {
  const actual = await importOriginal<any>();
  return {
    ...actual,
    createDb: vi.fn(() => mockDb),
    verifyJWT: vi.fn().mockResolvedValue({
      scope: 'customer',
      customer_id: 'cust_erase_1234',
      tv: 0,
    }),
    verifyPassword: vi.fn().mockResolvedValue(true),
  };
});

import { customerRouter } from '@ecommerce/shared-routes';
import { schema } from '@ecommerce/database';

describe('PDPL / GDPR Right-to-Erasure Cascade (DELETE /customer/me)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    deletedTables.length = 0;
    updatedTables.length = 0;
  });

  it('anonymizes customer & order PII and cascades deletion across sessions, addresses, wishlists, carts, and newsletter', async () => {
    // Call 1: requireCustomer check, Call 2: DELETE /customer/me customer lookup
    mockGet
      .mockResolvedValueOnce({ id: 'cust_erase_1234', status: 'active', token_version: 0, deleted_at: null })
      .mockResolvedValueOnce({ password_hash: 'pbkdf2$sha256$100000$s$h', token_version: 0, email: 'user@tanhdev.com' });

    const res = await customerRouter.request(
      '/customer/me',
      {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Cookie: 'aura_token=valid_jwt',
        },
        body: JSON.stringify({ password: 'ValidPassword123!' }),
      },
      { DB: {} as any, JWT_SECRET: 'secret-123' }
    );

    expect(res.status).toBe(200);
    const body = (await res.json()) as any;
    expect(body.success).toBe(true);

    // Verify customer update anonymized PII & cleared stripe/ip/note/status
    const customerUpdate = updatedTables.find((u) => u.table === schema.customers);
    expect(customerUpdate?.values).toMatchObject({
      email: 'deleted-cust_era@anonymized.local',
      status: 'deleted',
      stripe_customer_id: null,
      last_login_ip: null,
      note: null,
      password_hash: null,
    });

    // Verify orders PII was scrubbed
    const orderUpdate = updatedTables.find((u) => u.table === schema.orders);
    expect(orderUpdate?.values).toMatchObject({
      guest_email: null,
      shipping_address_json: null,
      billing_address_json: null,
    });

    // Verify cascading deletions across dependent tables
    expect(deletedTables).toEqual(
      expect.arrayContaining([
        schema.customerAddresses,
        schema.sessions,
        schema.wishlists,
        schema.carts,
        schema.newsletterSubscribers,
      ])
    );
  });
});
