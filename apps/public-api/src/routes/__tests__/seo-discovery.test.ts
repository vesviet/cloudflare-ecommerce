import { describe, it, expect } from 'vitest';
import seo from '../seo';

describe('Public API: SEO & Agent Discovery Endpoints', () => {
  const mockEnv = {
    DB: {} as any,
    CACHE_KV: {} as any,
    STOREFRONT_URL: 'https://aura-shop.tanhdev.com',
  };

  it('GET /robots.txt returns Content-Signal and Sitemap directives', async () => {
    const res = await seo.fetch(new Request('https://api-shop.tanhdev.com/robots.txt'), mockEnv);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/plain');
    const body = await res.text();
    expect(body).toContain('User-agent: *');
    expect(body).toContain('Content-Signal: ai-train=no, search=yes, ai-input=yes');
    expect(body).toContain('Sitemap: https://aura-shop.tanhdev.com/sitemap.xml');
  });

  it('GET /.well-known/api-catalog returns RFC 9727 linkset+json with ETag and CORS', async () => {
    const res = await seo.fetch(new Request('https://api-shop.tanhdev.com/.well-known/api-catalog'), mockEnv);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('application/linkset+json');
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
    expect(res.headers.get('etag')).toBeTruthy();

    const json = (await res.json()) as any;
    expect(Array.isArray(json.linkset)).toBe(true);
    expect(json.linkset[0].anchor).toBe('https://api-shop.tanhdev.com');
    expect(json.linkset[0]['service-meta'][0].href).toBe('https://api-shop.tanhdev.com/openapi.json');
    expect(json.linkset[0]['service-doc'][0].href).toBe('https://aura-shop.tanhdev.com/llms.txt');
  });

  it('GET /openapi.json returns live OpenAPI 3.0 spec with expected endpoints', async () => {
    const res = await seo.fetch(new Request('https://api-shop.tanhdev.com/openapi.json'), mockEnv);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('application/openapi+json');
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
    expect(res.headers.get('etag')).toBeTruthy();

    const spec = (await res.json()) as any;
    expect(spec.openapi).toBe('3.0.0');
    expect(spec.servers[0].url).toBe('https://api-shop.tanhdev.com');
    expect(spec.paths['/api/products']).toBeDefined();
    expect(spec.paths['/api/checkout']).toBeDefined();
    expect(spec.paths['/api/orders/track']).toBeDefined();
    expect(spec.paths['/api/checkout/guest']).toBeUndefined();
  });
});
