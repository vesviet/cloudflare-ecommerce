import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Hono } from 'hono';
import { sign } from 'hono/jwt';
import { jwtAuth } from '../jwtAuth';
import { apiKeyAuth } from '../apiKeyAuth';

vi.mock('cloudflare:workers', () => ({ DurableObject: class {} }));

const { mockVerifyJWT, mockDbGet } = vi.hoisted(() => ({
  mockVerifyJWT: vi.fn(),
  mockDbGet: vi.fn(),
}));

vi.mock('@ecommerce/database', () => ({
  verifyJWT: mockVerifyJWT,
  createDb: vi.fn(() => ({
    select: vi.fn(() => ({
      from: vi.fn(() => ({
        where: vi.fn(() => ({
          get: mockDbGet,
        })),
      })),
    })),
  })),
  schema: {
    customers: { id: 'id', status: 'status', token_version: 'token_version', deleted_at: 'deleted_at' },
  },
}));

import { requireCustomer } from '@ecommerce/shared-routes';

describe('Public API Auth Middlewares', () => {
  describe('jwtAuth', () => {
    it('TC-PUB-JWT-01: Missing JWT_SECRET Returns 500', async () => {
      const app = new Hono<{ Bindings: any }>();
      app.use('/protected', jwtAuth);
      app.get('/protected', (c) => c.json({ success: true }));

      const req = new Request('http://localhost/protected');
      // JWT_SECRET is not set in env
      const res = await app.fetch(req, {});

      expect(res.status).toBe(500);
      const body = (await res.json()) as any;
      expect(body).toEqual({
        success: false,
        error: 'Internal Server Error: Missing JWT_SECRET',
      });
    });

    it('TC-PUB-JWT-02: Delegates to Hono JWT Middleware when secret is present', async () => {
      const app = new Hono<{ Bindings: any }>();
      app.use('/protected', jwtAuth);
      app.get('/protected', (c) => c.json({ success: true, user: c.get('jwtPayload') }));

      const secret = 'test-secret-123';
      const token = await sign({ sub: 'user_1' }, secret);

      // Case A: Valid JWT Token
      const reqValid = new Request('http://localhost/protected', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const resValid = await app.fetch(reqValid, { JWT_SECRET: secret });

      expect(resValid.status).toBe(200);
      const bodyValid = (await resValid.json()) as any;
      expect(bodyValid.success).toBe(true);
      expect(bodyValid.user.sub).toBe('user_1');

      // Case B: Invalid / Missing JWT Token
      const reqInvalid = new Request('http://localhost/protected', {
        headers: { Authorization: 'Bearer invalid_token_string' },
      });
      const resInvalid = await app.fetch(reqInvalid, { JWT_SECRET: secret });

      expect(resInvalid.status).toBe(401);
    });
  });

  describe('apiKeyAuth', () => {
    it('TC-PUB-APIKEY-01: Valid API Key Grants Access', async () => {
      const app = new Hono<{ Bindings: any }>();
      app.use('/partner/*', apiKeyAuth);
      app.get('/partner/data', (c) => c.json({ success: true }));

      const env = { PARTNER_API_KEYS: 'key123,key456' };

      // Key 1
      const req1 = new Request('http://localhost/partner/data', {
        headers: { 'x-api-key': 'key123' },
      });
      const res1 = await app.fetch(req1, env);
      expect(res1.status).toBe(200);
      expect(await res1.json()).toEqual({ success: true });

      // Key 2
      const req2 = new Request('http://localhost/partner/data', {
        headers: { 'x-api-key': 'key456' },
      });
      const res2 = await app.fetch(req2, env);
      expect(res2.status).toBe(200);
      expect(await res2.json()).toEqual({ success: true });
    });

    it('TC-PUB-APIKEY-02: Missing / Invalid API Key Returns 401', async () => {
      const app = new Hono<{ Bindings: any }>();
      app.use('/partner/*', apiKeyAuth);
      app.get('/partner/data', (c) => c.json({ success: true }));

      const env = { PARTNER_API_KEYS: 'key123,key456' };

      // Case A: Missing header
      const reqMissing = new Request('http://localhost/partner/data');
      const resMissing = await app.fetch(reqMissing, env);
      expect(resMissing.status).toBe(401);
      expect(await resMissing.json()).toEqual({
        success: false,
        error: 'Unauthorized: Invalid API Key',
      });

      // Case B: Unlisted / Invalid key
      const reqInvalid = new Request('http://localhost/partner/data', {
        headers: { 'x-api-key': 'wrong_key' },
      });
      const resInvalid = await app.fetch(reqInvalid, env);
      expect(resInvalid.status).toBe(401);
      expect(await resInvalid.json()).toEqual({
        success: false,
        error: 'Unauthorized: Invalid API Key',
      });
    });
  });

  describe('requireCustomer hardening', () => {
    const createProtectedApp = () => {
      const app = new Hono<{ Bindings: any; Variables: { customerId: string } }>();
      app.use('/me', requireCustomer());
      app.get('/me', (c) => c.json({ success: true, customerId: c.get('customerId') }));
      return app;
    };

    beforeEach(() => {
      vi.clearAllMocks();
    });

    it('rejects utility-scoped JWT tokens (2fa-login, password-reset, order-receipt) with 401', async () => {
      const app = createProtectedApp();
      for (const scope of ['2fa-login', 'password-reset', 'order-receipt']) {
        mockVerifyJWT.mockResolvedValueOnce({ customer_id: 'cust_1', scope, tv: 0 });
        const res = await app.fetch(
          new Request('http://localhost/me', { headers: { Cookie: 'aura_token=scoped_tok' } }),
          { JWT_SECRET: 'secret', DB: {} }
        );
        expect(res.status).toBe(401);
      }
      expect(mockDbGet).not.toHaveBeenCalled();
    });

    it('rejects revoked session when token_version does not match DB with 401', async () => {
      const app = createProtectedApp();
      mockVerifyJWT.mockResolvedValueOnce({ customer_id: 'cust_1', tv: 0 });
      mockDbGet.mockResolvedValueOnce({ status: 'active', token_version: 2, deleted_at: null });

      const res = await app.fetch(
        new Request('http://localhost/me', { headers: { Cookie: 'aura_token=old_tok' } }),
        { JWT_SECRET: 'secret', DB: {} }
      );
      expect(res.status).toBe(401);
    });

    it('rejects suspended customer with 403', async () => {
      const app = createProtectedApp();
      mockVerifyJWT.mockResolvedValueOnce({ customer_id: 'cust_1', tv: 1 });
      mockDbGet.mockResolvedValueOnce({ status: 'suspended', token_version: 1, deleted_at: null });

      const res = await app.fetch(
        new Request('http://localhost/me', { headers: { Cookie: 'aura_token=susp_tok' } }),
        { JWT_SECRET: 'secret', DB: {} }
      );
      expect(res.status).toBe(403);
    });

    it('allows active customer with matching token_version and sets customerId', async () => {
      const app = createProtectedApp();
      mockVerifyJWT.mockResolvedValueOnce({ customer_id: 'cust_1', scope: 'customer', tv: 1 });
      mockDbGet.mockResolvedValueOnce({ status: 'active', token_version: 1, deleted_at: null });

      const res = await app.fetch(
        new Request('http://localhost/me', { headers: { Cookie: 'aura_token=ok_tok' } }),
        { JWT_SECRET: 'secret', DB: {} }
      );
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ success: true, customerId: 'cust_1' });
    });
  });
});
