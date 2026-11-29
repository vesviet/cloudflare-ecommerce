import { Hono } from 'hono';
import { createDb } from '@ecommerce/database';
import { CatalogService, CacheService } from '@ecommerce/core-services';

const catalog = new Hono<{ Bindings: { DB: D1Database; CACHE_KV: KVNamespace } }>();

catalog.get('/', async (c) => {
  try {
    const categorySlug = c.req.query('category') || '';
    const limit = Math.min(100, Math.max(1, parseInt(c.req.query('limit') || '20', 10) || 20));
    const offset = Math.max(0, parseInt(c.req.query('offset') || '0', 10) || 0);
    const ua = c.req.header('user-agent') || '';
    console.log(`[Catalog GET] Request User-Agent: "${ua}"`);
    // 1. Get current cache generation
    const generation = await CacheService.getGeneration(c.env);
    const queryParams = { category: categorySlug, limit: String(limit), offset: String(offset) };

    // 2. Try Cache
    const cached = await CacheService.getCachedList(c.env, generation, queryParams);
    if (cached) {
      c.header('X-Cache', 'HIT');
      return c.json({ success: true, data: cached });
    }

    // 3. Cache Miss - Fetch from D1
    const db = createDb(c.env.DB);
    const data = await CatalogService.getCatalogList(db, categorySlug, { limit, offset });

    // 4. Update Cache Async
    c.executionCtx.waitUntil(
      CacheService.setCachedList(c.env, generation, queryParams, data)
    );

    c.header('X-Cache', 'MISS');
    return c.json({ success: true, data });
  } catch (err: any) {
    console.error('Catalog get list error:', err);
    return c.json({ success: false, error: 'Internal server error' }, 500);
  }
});

// ROUTE ORDER SAFETY: Hono matches routes in declaration order.
// GET /search MUST be registered BEFORE GET /:slug to prevent requests to /search
// from being shadowed or interpreted as a product slug query (slug="search").
catalog.get('/search', async (c) => {
  try {
    const q = c.req.query('q');
    if (!q) return c.json({ success: false, error: 'Missing query param' }, 400);

    const generation = await CacheService.getGeneration(c.env);
    const queryParams = { q };

    const cached = await CacheService.getCachedList(c.env, generation, queryParams);
    if (cached) {
      c.header('X-Cache', 'HIT');
      return c.json({ success: true, data: cached });
    }

    const db = createDb(c.env.DB);
    const data = await CatalogService.searchCatalog(db, q);

    c.executionCtx.waitUntil(
      CacheService.setCachedList(c.env, generation, queryParams, data)
    );

    c.header('X-Cache', 'MISS');
    return c.json({ success: true, data });
  } catch (err: any) {
    console.error('Catalog search error:', err);
    return c.json({ success: false, error: 'Internal server error' }, 500);
  }
});

// Parameterized slug route - MUST be declared AFTER specific routes like /search to avoid shadowing.
catalog.get('/:slug', async (c) => {
  try {
    const slug = c.req.param('slug');
    
    // 1. Try Cache (Item caches don't use generation tag)
    const cached = await CacheService.getCachedItem(c.env, slug);
    if (cached) {
      c.header('X-Cache', 'HIT');
      return c.json({ success: true, data: cached });
    }

    // 2. Cache Miss - Fetch from D1
    const db = createDb(c.env.DB);
    const data = await CatalogService.getCatalogItem(db, slug);

    if (!data) return c.json({ success: false, error: 'Not found' }, 404);

    // 3. Update Cache Async
    c.executionCtx.waitUntil(
      CacheService.setCachedItem(c.env, slug, data)
    );

    c.header('X-Cache', 'MISS');
    return c.json({ success: true, data });
  } catch (err: any) {
    console.error('Catalog get item error:', err);
    return c.json({ success: false, error: 'Internal server error' }, 500);
  }
});

export default catalog;
