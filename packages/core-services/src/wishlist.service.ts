import { and, eq, inArray, isNull, sql } from 'drizzle-orm';
import * as localSchema from './local-schema';
import { createDb } from '@ecommerce/database';

export class WishlistService {
  /**
   * Retrieves the wishlist for a customer using batched queries, excluding soft-deleted products.
   */
  static async getWishlist(dbInstance: any, customerId: string) {
    const drizzleDb = (typeof dbInstance.select === 'function') ? dbInstance : createDb(dbInstance);

    const customer = await drizzleDb.select({
      metafields_json: localSchema.customers.metafields_json
    })
      .from(localSchema.customers)
      .where(eq(localSchema.customers.id, customerId))
      .get();

    let productIds: string[] = [];
    if (customer && customer.metafields_json) {
      try {
        const metafields = JSON.parse(customer.metafields_json);
        if (metafields && Array.isArray(metafields.wishlist)) {
          productIds = metafields.wishlist;
        }
      } catch { /* ignore */ }
    }

    if (productIds.length === 0) return [];

    const [productsRows, priceRows, invRows, assetRows] = await Promise.all([
      drizzleDb.select({
        id: localSchema.products.id,
        title: localSchema.products.title,
        slug: localSchema.products.slug,
        status: localSchema.products.status,
      })
        .from(localSchema.products)
        .where(and(
          inArray(localSchema.products.id, productIds),
          isNull(localSchema.products.deleted_at)
        ))
        .all(),
      drizzleDb.select({
        product_id: localSchema.priceListItems.product_id,
        price: localSchema.priceListItems.price,
      })
        .from(localSchema.priceListItems)
        .where(inArray(localSchema.priceListItems.product_id, productIds))
        .all(),
      drizzleDb.select({
        product_id: localSchema.inventoryLevels.product_id,
        stock_quantity: localSchema.inventoryLevels.stock_quantity,
      })
        .from(localSchema.inventoryLevels)
        .where(inArray(localSchema.inventoryLevels.product_id, productIds))
        .all(),
      drizzleDb.select({
        product_id: localSchema.productAssets.product_id,
        url: localSchema.assets.url,
        alt_text: localSchema.assets.alt_text,
      })
        .from(localSchema.productAssets)
        .join(localSchema.assets, eq(localSchema.productAssets.asset_id, localSchema.assets.id))
        .where(inArray(localSchema.productAssets.product_id, productIds))
        .orderBy(localSchema.productAssets.position)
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

      const price = priceMap.get(productId) || 0;
      const totalStock = stockMap.get(productId) || 0;
      const productAssets = assetMap.get(productId) || [];

      items.push({
        wishlist_id: `wlist_${productId}`,
        product_id: productId,
        created_at: new Date().toISOString(),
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
        }
      });
    }

    return items;
  }

  /**
   * Adds an item to the wishlist.
   */
  static async addItem(drizzleDb: any, customerId: string, productId: string) {
    const customer = await drizzleDb.select()
      .from(localSchema.customers)
      .where(eq(localSchema.customers.id, customerId))
      .get();
    
    if (!customer) {
      throw new Error('Customer not found');
    }

    let metafields: any = {};
    if (customer.metafields_json) {
      try {
        metafields = JSON.parse(customer.metafields_json) || {};
      } catch (e) {}
    }
    if (!Array.isArray(metafields.wishlist)) {
      metafields.wishlist = [];
    }

    if (metafields.wishlist.includes(productId)) {
      return {
        id: `wlist_${productId}`,
        customer_id: customerId,
        product_id: productId,
      };
    }

    metafields.wishlist.push(productId);

    await drizzleDb.update(localSchema.customers)
      .set({
        metafields_json: JSON.stringify(metafields),
        updated_at: sql`CURRENT_TIMESTAMP`
      })
      .where(eq(localSchema.customers.id, customerId))
      .run();

    return {
      id: `wlist_${productId}`,
      customer_id: customerId,
      product_id: productId,
    };
  }

  /**
   * Removes an item from the wishlist.
   */
  static async removeItem(drizzleDb: any, customerId: string, productId: string) {
    const customer = await drizzleDb.select()
      .from(localSchema.customers)
      .where(eq(localSchema.customers.id, customerId))
      .get();
    
    if (!customer) {
      return false;
    }

    let metafields: any = {};
    if (customer.metafields_json) {
      try {
        metafields = JSON.parse(customer.metafields_json) || {};
      } catch (e) {}
    }
    if (Array.isArray(metafields.wishlist)) {
      metafields.wishlist = metafields.wishlist.filter((id: string) => id !== productId);
      await drizzleDb.update(localSchema.customers)
        .set({
          metafields_json: JSON.stringify(metafields),
          updated_at: sql`CURRENT_TIMESTAMP`
        })
        .where(eq(localSchema.customers.id, customerId))
        .run();
    }

    return true;
  }

  /**
   * Merges multiple product IDs into the customer's wishlist (e.g. upon login).
   */
  static async mergeWishlist(drizzleDb: any, customerId: string, productIds: string[]) {
    if (!productIds || productIds.length === 0) return [];

    const customer = await drizzleDb.select()
      .from(localSchema.customers)
      .where(eq(localSchema.customers.id, customerId))
      .get();
    
    if (!customer) {
      throw new Error('Customer not found');
    }

    let metafields: any = {};
    if (customer.metafields_json) {
      try {
        metafields = JSON.parse(customer.metafields_json) || {};
      } catch (e) {}
    }
    if (!Array.isArray(metafields.wishlist)) {
      metafields.wishlist = [];
    }

    const current = metafields.wishlist;
    const addedItems = [];
    for (const pid of productIds) {
      if (!current.includes(pid)) {
        current.push(pid);
        addedItems.push({
          id: `wlist_${pid}`,
          customer_id: customerId,
          product_id: pid,
        });
      }
    }

    if (addedItems.length > 0) {
      await drizzleDb.update(localSchema.customers)
        .set({
          metafields_json: JSON.stringify(metafields),
          updated_at: sql`CURRENT_TIMESTAMP`
        })
        .where(eq(localSchema.customers.id, customerId))
        .run();
    }

    return addedItems;
  }
}
