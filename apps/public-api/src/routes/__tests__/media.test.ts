import { describe, it, expect, vi } from 'vitest';

vi.mock('cloudflare:workers', () => ({
  DurableObject: class {},
}));

import { Hono } from 'hono';
import { mediaRouter } from '@ecommerce/shared-routes';

describe('Shared Media Router Guard & Cache Headers', () => {
  const createApp = () => {
    const app = new Hono<{ Bindings: any }>();
    app.route('/media', mediaRouter);
    return app;
  };

  it('rejects path traversal and malformed keys with 400', async () => {
    const app = createApp();
    const env = {
      PRODUCTS_R2: { get: vi.fn() },
      CMS_R2: { get: vi.fn() },
    };

    const encodedTraversal = await app.request('/media/products/..%2F..%2Fsecret.png', {}, env);
    expect(encodedTraversal.status).toBe(400);

    const backslashTraversal = await app.request('/media/cms/foo%5C..%5Cbar.png', {}, env);
    expect(backslashTraversal.status).toBe(400);

    const unknownPrefix = await app.request('/media/private/file.png', {}, env);
    expect(unknownPrefix.status).toBe(400);

    expect(env.PRODUCTS_R2.get).not.toHaveBeenCalled();
    expect(env.CMS_R2.get).not.toHaveBeenCalled();
  });

  it('serves R2 object with immutable Cache-Control header', async () => {
    const app = createApp();
    const env = {
      PRODUCTS_R2: {
        get: vi.fn().mockResolvedValue({
          httpEtag: '"etag-123"',
          writeHttpMetadata: (headers: Headers) => headers.set('content-type', 'image/webp'),
          body: new Uint8Array([1, 2, 3]),
        }),
      },
      CMS_R2: { get: vi.fn() },
    };

    const res = await app.request('/media/products/shoe-1.webp', {}, env);
    expect(res.status).toBe(200);
    expect(env.PRODUCTS_R2.get).toHaveBeenCalledWith('shoe-1.webp');
    expect(res.headers.get('Cache-Control')).toBe('public, max-age=31536000, immutable');
    expect(res.headers.get('etag')).toBe('"etag-123"');
  });
});
