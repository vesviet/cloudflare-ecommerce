import { describe, it, expect, vi, beforeEach } from 'vitest';
import { WishlistService } from '../wishlist.service';
import * as localSchema from '../local-schema';

describe('WishlistService.getWishlist', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('uses constant batched queries instead of N+1 for 5 wishlist items and omits deleted products', async () => {
    const productIds = ['p1', 'p2', 'p3', 'p4', 'p5'];
    let selectCalls = 0;

    const mockDb: any = {
      select: vi.fn(() => {
        selectCalls++;
        return {
          from: vi.fn((table: any) => ({
            join: vi.fn(() => ({
              where: vi.fn(() => ({
                orderBy: vi.fn(() => ({
                  all: vi.fn(async () => [
                    { product_id: 'p1', url: 'https://cdn.tanhdev.com/p1.webp', alt_text: 'Chair 1' },
                  ]),
                })),
              })),
            })),
            where: vi.fn(() => ({
              get: vi.fn(async () => {
                if (table === localSchema.customers) {
                  return { metafields_json: JSON.stringify({ wishlist: productIds }) };
                }
                return null;
              }),
              all: vi.fn(async () => {
                if (table === localSchema.products) {
                  // Simulate p3 soft-deleted (omitted by isNull(deleted_at) filter in SQL)
                  return [
                    { id: 'p1', title: 'Sober Chair', slug: 'sober-chair', status: 'published' },
                    { id: 'p2', title: 'Sober Table', slug: 'sober-table', status: 'published' },
                    { id: 'p4', title: 'Sober Sofa', slug: 'sober-sofa', status: 'published' },
                    { id: 'p5', title: 'Sober Lamp', slug: 'sober-lamp', status: 'published' },
                  ];
                }
                if (table === localSchema.priceListItems) {
                  return [
                    { product_id: 'p1', price: 4500000 },
                    { product_id: 'p2', price: 8900000 },
                  ];
                }
                if (table === localSchema.inventoryLevels) {
                  return [
                    { product_id: 'p1', stock_quantity: 2 },
                    { product_id: 'p1', stock_quantity: 3 },
                    { product_id: 'p2', stock_quantity: 0 },
                  ];
                }
                return [];
              }),
            })),
          })),
        };
      }),
    };

    const items = await WishlistService.getWishlist(mockDb, 'cust_1');

    // 1 customer lookup + 4 batched table queries = 5 total queries for 5 items
    expect(selectCalls).toBe(5);
    expect(items.map((i: any) => i.product_id)).toEqual(['p1', 'p2', 'p4', 'p5']);
    expect(items[0].product.in_stock).toBe(true);
    expect(items[0].product.prices.price).toBe(4500000);
    expect(items[0].product.images).toEqual([{ url: 'https://cdn.tanhdev.com/p1.webp', alt_text: 'Chair 1' }]);
    expect(items[1].product.in_stock).toBe(false);
  });
});
