import { describe, it, expect, vi } from 'vitest';
import { Hono } from 'hono';

vi.mock('cloudflare:workers', () => ({ DurableObject: class {} }));

import { clientIp, rateLimit } from '@ecommerce/shared-routes';

describe('RateLimit clientIp Spoofing Guard (CF-08)', () => {
  const createProbeApp = () => {
    const app = new Hono<{ Bindings: any }>();
    app.get('/ip', (c) => c.json({ ip: clientIp(c) }));
    app.get(
      '/limited',
      rateLimit({
        binding: 'TEST_LIMITER',
        scope: 'probe',
        key: (c) => clientIp(c),
        retryAfterSeconds: 60,
      }),
      (c) => c.json({ ok: true })
    );
    return app;
  };

  it('prefers CF-Connecting-IP over X-Forwarded-For', async () => {
    const app = createProbeApp();
    const res = await app.request(
      '/ip',
      {
        headers: {
          'CF-Connecting-IP': '203.0.113.10',
          'X-Forwarded-For': '198.51.100.99',
        },
      },
      { ENVIRONMENT: 'production' }
    );
    expect(await res.json()).toEqual({ ip: '203.0.113.10' });
  });

  it('ignores spoofable X-Forwarded-For when ENVIRONMENT is production', async () => {
    const app = createProbeApp();
    const res = await app.request(
      '/ip',
      { headers: { 'X-Forwarded-For': '198.51.100.99' } },
      { ENVIRONMENT: 'production' }
    );
    expect(await res.json()).toEqual({ ip: 'unknown-ip' });
  });

  it('extracts first hop from X-Forwarded-For in non-production environments', async () => {
    const app = createProbeApp();
    const res = await app.request(
      '/ip',
      { headers: { 'X-Forwarded-For': ' 198.51.100.5 , 10.0.0.1 ' } },
      { ENVIRONMENT: 'development' }
    );
    expect(await res.json()).toEqual({ ip: '198.51.100.5' });
  });

  it('returns 429 with Retry-After header when limiter blocks request', async () => {
    const app = createProbeApp();
    const limitMock = vi.fn().mockResolvedValue({ success: false });
    const res = await app.request(
      '/limited',
      { headers: { 'CF-Connecting-IP': '203.0.113.10' } },
      { ENVIRONMENT: 'production', TEST_LIMITER: { limit: limitMock } }
    );
    expect(res.status).toBe(429);
    expect(res.headers.get('Retry-After')).toBe('60');
    expect(limitMock).toHaveBeenCalledWith({ key: 'probe:203.0.113.10' });
  });
});
