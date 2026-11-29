import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('cloudflare:workers', () => ({
  DurableObject: class {},
}));

const mockDbGet = vi.fn();
const mockDbAll = vi.fn();
const mockDbRun = vi.fn().mockResolvedValue({ meta: { changes: 1 } });

const mockDbChain: any = {
  select: vi.fn(() => mockDbChain),
  from: vi.fn(() => mockDbChain),
  where: vi.fn(() => mockDbChain),
  limit: vi.fn(() => mockDbChain),
  update: vi.fn(() => mockDbChain),
  set: vi.fn(() => mockDbChain),
  batch: vi.fn().mockResolvedValue([]),
  get: mockDbGet,
  all: mockDbAll,
  run: mockDbRun,
};

vi.mock('@ecommerce/database', async (importOriginal) => {
  const actual = await importOriginal<any>();
  return {
    ...actual,
    signJWT: vi.fn().mockResolvedValue('signed-recovery-jwt'),
    createDb: vi.fn(() => mockDbChain),
  };
});

import worker from '../index';

describe('Public API Queue Consumers & Cart Recovery Enqueueing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockDbRun.mockResolvedValue({ meta: { changes: 1 } });
  });

  it('handles ORDER_DELIVERED event via EVENT_QUEUE using configured FROM_EMAIL', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}', { status: 200 }));
    mockDbGet.mockResolvedValueOnce({ id: 'ord-deliv-1', guest_email: 'guest@tanhdev.com', customer_id: null });

    const msg = { id: 'm1', body: { type: 'ORDER_DELIVERED', orderId: 'ord-deliv-1', carrierName: 'GHN', trackingNumber: 'GHN123' }, ack: vi.fn(), retry: vi.fn() };
    await worker.queue({ queue: 'ecommerce-events-prod', messages: [msg] } as any, {
      DB: {} as any,
      RESEND_API_KEY: 're_test_123',
      FROM_EMAIL: 'Aura Store <orders@tanhdev.com>',
    } as any);

    expect(msg.ack).toHaveBeenCalledTimes(1);
    expect(msg.retry).not.toHaveBeenCalled();
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://api.resend.com/emails',
      expect.objectContaining({
        method: 'POST',
        body: expect.stringContaining('Order Delivered #ORD-DELI'),
      })
    );
    const body = JSON.parse((fetchSpy.mock.calls[0][1] as any).body);
    expect(body.from).toBe('Aura Store <orders@tanhdev.com>');
    expect(body.to).toEqual(['guest@tanhdev.com']);
    fetchSpy.mockRestore();
  });

  it('consumes cart-recovery-queue-prod messages idempotently and marks email sent', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}', { status: 200 }));
    mockDbGet
      .mockResolvedValueOnce({ status: 'active', abandoned_email_sent_at: null })
      .mockResolvedValueOnce({ email: 'buyer@tanhdev.com', first_name: 'Lan' });

    const msg = { id: 'm2', body: { cartId: 'cart-1', customerId: 'cust-1' }, ack: vi.fn(), retry: vi.fn() };
    await worker.queue({ queue: 'cart-recovery-queue-prod', messages: [msg] } as any, {
      DB: {} as any,
      JWT_SECRET: 'secret',
      RESEND_API_KEY: 're_test_123',
      STOREFRONT_URL: 'https://aura-shop.tanhdev.com',
    } as any);

    expect(msg.ack).toHaveBeenCalledTimes(1);
    expect(msg.retry).not.toHaveBeenCalled();
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(mockDbChain.update).toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('skips duplicate cart-recovery-queue-prod delivery when email was already sent', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}', { status: 200 }));
    mockDbGet.mockResolvedValueOnce({ status: 'active', abandoned_email_sent_at: 1700000000 });

    const msg = { id: 'm3', body: { cartId: 'cart-dup', customerId: 'cust-1' }, ack: vi.fn(), retry: vi.fn() };
    await worker.queue({ queue: 'cart-recovery-queue-prod', messages: [msg] } as any, {
      DB: {} as any,
      RESEND_API_KEY: 're_test_123',
    } as any);

    expect(msg.ack).toHaveBeenCalledTimes(1);
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('enqueues abandoned carts to CART_RECOVERY_QUEUE during hourly cron when bound', async () => {
    const queueSend = vi.fn().mockResolvedValue(undefined);
    mockDbAll
      .mockResolvedValueOnce([]) // pendingOrders
      .mockResolvedValueOnce([{ id: 'cart-cron-1', customer_id: 'cust-cron-1' }]); // abandonedCarts

    await worker.scheduled({ cron: '0 * * * *' }, {
      DB: {} as any,
      CART_RECOVERY_QUEUE: { send: queueSend },
    } as any, {});

    expect(queueSend).toHaveBeenCalledWith({ cartId: 'cart-cron-1', customerId: 'cust-cron-1' });
  });

  it('generates and echoes X-Request-Id correlation header on HTTP responses', async () => {
    const resGenerated = await worker.fetch(new Request('https://api-shop.tanhdev.com/'), { DB: {} } as any);
    expect(resGenerated.status).toBe(200);
    expect(resGenerated.headers.get('X-Request-Id')).toBeTruthy();

    const resEchoed = await worker.fetch(
      new Request('https://api-shop.tanhdev.com/', { headers: { 'x-request-id': 'req-trace-abc' } }),
      { DB: {} } as any
    );
    expect(resEchoed.headers.get('X-Request-Id')).toBe('req-trace-abc');
  });
});
