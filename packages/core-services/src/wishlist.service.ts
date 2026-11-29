import { and, eq, inArray, isNull, sql } from 'drizzle-orm';
import { createDb, schema, type AppDb } from '@ecommerce/database';

export class WishlistService {
  /**
   * Retrieves the wishlist for a customer using the relational wishlists table
   * (with read-only fallback to legacy customers.metafields_json) and batched queries.
   */
  static async getWishlist(dbInstance: AppDb | any, customerId: string) {
    const drizzleDb = (typeof dbInstance?.select === 'function') ? dbInstance : createDb(dbInstance);

    const wishlistRows = await drizzleDb
      .select({
        id: schema.wishlists.id,
        product_id: schema.wishlists.product_id,
        created_at: schema.wishlists.created_at,
      })
      .from(schema.wishlists)
      .where(eq(schema.wishlists.customer_id, customerId))
      .all();

    let productIds: string[] = [];
    const relMetaByProduct = new Map<string, { id: string; created_at?: string | null }>();

    if (Array.isArray(wishlistRows) && wishlistRows.length > 0) {
      for (const row of wishlistRows) {
        if (row?.product_id && !relMetaByProduct.has(row.product_id)) {
          productIds.push(row.product_id);
          relMetaByProduct.set(row.product_id, { id: row.id, created_at: row.created_at });
        }
      }
    } else {
      const customer = await drizzleDb
        .select({ metafields_json: schema.customers.metafields_json })
        .from(schema.customers)
        .where(eq(schema.customers.id, customerId))
        .get();

      if (customer?.metafields_json) {
        try {
          const metafields = JSON.parse(customer.metafields_json);
          if (metafields && Array.isArray(metafields.wishlist)) {
            productIds = metafields.wishlist;
          }
        } catch { /* ignore */ }
      }
    }

    if (productIds.length === 0) return [];

    const [productsRows, priceRows, invRows, assetRows] = await Promise.all([
      drizzleDb
        .select({
          id: schema.products.id,
          title: schema.products.title,
          slug: schema.products.slug,
          status: schema.products.status,
        })
        .from(schema.products)
        .where(and(
          inArray(schema.products.id, productIds),
          isNull(schema.products.deleted_at)
        ))
        .all(),
      drizzleDb
        .select({
          product_id: schema.priceListItems.product_id,
          price: schema.priceListItems.price,
        })
        .from(schema.priceListItems)
        .where(inArray(schema.priceListItems.product_id, productIds))
        .all(),
      drizzleDb
        .select({
          product_id: schema.inventoryLevels.product_id,
          stock_quantity: schema.inventoryLevels.stock_quantity,
        })
        .from(schema.inventoryLevels)
        .where(inArray(schema.inventoryLevels.product_id, productIds))
        .all(),
      drizzleDb
        .select({
          product_id: schema.productAssets.product_id,
          url: schema.assets.url,
          alt_text: schema.assets.alt_text,
        })
        .from(schema.productAssets)
        .join(schema.assets, eq(schema.productAssets.asset_id, schema.assets.id))
        .where(inArray(schema.productAssets.product_id, productIds))
        .orderBy(schema.productAssets.position)
        .all(),
    ]);

    const productMap = new Map<string, any>();
    for (const p of productsRows || []) {
      productMap.set(p.id, p);
    }

    const priceMap = new Map<string, number>();
    for (const row of priceRows || []) {
      if (!priceMap.has(row.product_id) && row.price !== undefined && row.price !== null) {
        priceMap.set(row.product_id, row.price);
      }
    }

    const stockMap = new Map<string, number>();
    for (const row of invRows || []) {
      stockMap.set(row.product_id, (stockMap.get(row.product_id) || 0) + (row.stock_quantity || 0));
    }

    const assetMap = new Map<string, Array<{ url: string; alt_text: string }>>();
    for (const row of assetRows || []) {
      if (!row?.url) continue;
      const list = assetMap.get(row.product_id) || [];
      list.push({ url: row.url, alt_text: row.alt_text });
      assetMap.set(row.product_id, list);
    }

    const items = [];
    for (const productId of productIds) {
      const product = productMap.get(productId);
      if (!product) continue;

      const relMeta = relMetaByProduct.get(productId);
      const price = priceMap.get(productId) || 0;
      const totalStock = stockMap.get(productId) || 0;
      const productAssets = assetMap.get(productId) || [];

      items.push({
        wishlist_id: relMeta?.id || `wlist_${productId}`,
        product_id: productId,
        created_at: relMeta?.created_at || new Date().toISOString(),
        product: {
          id: product.id,
          name: product.title,
          slug: product.slug,
          status: product.status,
          images: productAssets,
          prices: {
            price,
            regular_price: price,
            currency_code: 'VND',
          },
          in_stock: totalStock > 0,
        },
      });
    }

    return items;
  }

  /** Adds a product to the relational wishlists table (idempotent per customer+product). */
  static async addItem(drizzleDb: AppDb | any, customerId: string, productId: string) {
    const customer = await drizzleDb
      .select({ id: schema.customers.id })
      .from(schema.customers)
      .where(eq(schema.customers.id, customerId))
      .get();

    if (!customer) {
      throw new Error('Customer not found');
    }

    const existing = await drizzleDb
      .select({ id: schema.wishlists.id })
      .from(schema.wishlists)
      .where(and(eq(schema.wishlists.customer_id, customerId), eq(schema.wishlists.product_id, productId)))
      .get();

    if (existing) {
      return { id: existing.id, customer_id: customerId, product_id: productId };
    }

    const newId = `wlist_${crypto.randomUUID()}`;
    await drizzleDb
      .insert(schema.wishlists)
      .values({ id: newId, customer_id: customerId, product_id: productId })
      .run();

    return { id: newId, customer_id: customerId, product_id: productId };
  }

  /** Removes a product from the relational wishlists table and strips legacy metafields entry if present. */
  static async removeItem(drizzleDb: AppDb | any, customerId: string, productId: string) {
    const customer = await drizzleDb
      .select({ id: schema.customers.id, metafields_json: schema.customers.metafields_json })
      .from(schema.customers)
      .where(eq(schema.customers.id, customerId))
      .get();

    if (!customer) {
      return false;
    }

    await drizzleDb
      .delete(schema.wishlists)
      .where(and(eq(schema.wishlists.customer_id, customerId), eq(schema.wishlists.product_id, productId)))
      .run();

    if (customer.metafields_json) {
      try {
        const metafields = JSON.parse(customer.metafields_json) || {};
        if (Array.isArray(metafields.wishlist) && metafields.wishlist.includes(productId)) {
          metafields.wishlist = metafields.wishlist.filter((id: string) => id !== productId);
          await drizzleDb
            .update(schema.customers)
            .set({ metafields_json: JSON.stringify(metafields), updated_at: sql`CURRENT_TIMESTAMP` })
            .where(eq(schema.customers.id, customerId))
            .run();
        }
      } catch { /* ignore */ }
    }

    return true;
  }

  /** Merges guest wishlist product IDs into the relational wishlists table without duplicates. */
  static async mergeWishlist(drizzleDb: AppDb | any, customerId: string, productIds: string[]) {
    const uniqueIds = [...new Set((productIds || []).filter(Boolean))];
    if (uniqueIds.length === 0) return [];

    const customer = await drizzleDb
      .select({ id: schema.customers.id })
      .from(schema.customers)
      .where(eq(schema.customers.id, customerId))
      .get();

    if (!customer) {
      throw new Error('Customer not found');
    }

    const existingRows = await drizzleDb
      .select({ product_id: schema.wishlists.product_id })
      .from(schema.wishlists)
      .where(and(eq(schema.wishlists.customer_id, customerId), inArray(schema.wishlists.product_id, uniqueIds)))
      .all();

    const existingSet = new Set((existingRows || []).map((r: any) => r.product_id));
    const addedItems = uniqueIds
      .filter((pid) => !existingSet.has(pid))
      .map((pid) => ({
        id: `wlist_${crypto.randomUUID()}`,
        customer_id: customerId,
        product_id: pid,
      }));

    if (addedItems.length > 0) {
      await drizzleDb.insert(schema.wishlists).values(addedItems).run();
    }

    return addedItems;
  }
}
