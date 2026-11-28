import { Hono } from 'hono';

const media = new Hono<{ Bindings: { PRODUCTS_R2: R2Bucket, CMS_R2: R2Bucket } }>();

media.get('/*', async (c) => {
  const path = c.req.path; // e.g. /media/products/123.jpg or /media/cms/456.jpg
  // Extract key by removing '/media/' or '/api/media/' prefix
  const rawKey = path.replace(/^\/?(api\/)?media\//, '');
  let decodedKey = rawKey;
  try {
    decodedKey = decodeURIComponent(rawKey);
  } catch {
    return c.json({ success: false, error: 'Invalid media path' }, 400);
  }

  if (
    !decodedKey ||
    rawKey.includes('..') ||
    decodedKey.includes('..') ||
    decodedKey.includes('\\') ||
    decodedKey.includes('\0') ||
    decodedKey.startsWith('/')
  ) {
    return c.json({ success: false, error: 'Invalid media path' }, 400);
  }

  const edgeCache = typeof caches !== 'undefined' ? (caches as any).default : undefined;
  if (edgeCache) {
    const cached = await edgeCache.match(c.req.url);
    if (cached) return cached;
  }

  let object;
  if (decodedKey.startsWith('products/')) {
    const bucketKey = decodedKey.replace(/^products\//, '');
    if (!bucketKey) return c.json({ success: false, error: 'Invalid media path' }, 400);
    object = await c.env.PRODUCTS_R2.get(bucketKey);
  } else if (decodedKey.startsWith('cms/')) {
    const bucketKey = decodedKey.replace(/^cms\//, '');
    if (!bucketKey) return c.json({ success: false, error: 'Invalid media path' }, 400);
    object = await c.env.CMS_R2.get(bucketKey);
  } else {
    return c.json({ success: false, error: 'Invalid media path' }, 400);
  }

  if (!object) {
    return c.json({ success: false, error: 'File not found' }, 404);
  }

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('etag', object.httpEtag);
  headers.set('Cache-Control', 'public, max-age=31536000, immutable');

  const response = new Response(object.body, { headers });
  if (edgeCache) {
    try {
      c.executionCtx.waitUntil(edgeCache.put(c.req.url, response.clone()));
    } catch {
      // Hono throws when executionCtx is unavailable outside Cloudflare Workers.
    }
  }
  return response;
});

export default media;
