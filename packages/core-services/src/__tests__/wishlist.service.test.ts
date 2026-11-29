import { describe, it, expect, vi, beforeEach } from 'vitest';
import { WishlistService } from '../wishlist.service';
import { schema } from '@ecommerce/database';

function makeWishlistMockDb(opts: {
  relationalRows?: Array<{ id: string; product_id: string; created_at?: string }>;
  customerRow?: any;
  existingItem?: any;
} = {}) {
  let selectCalls = 0;
  const insertValues = vi.fn().mockReturnValue({ run: vi.fn().mockResolvedValue({ meta: { changes: 1 } }) });
  const deleteRun = vi.fn().mockResolvedValue({ meta: { changes: 1 } });
  const updateRun = vi.fn().mockResolvedValue({ meta: { changes: 1 } });

  const db: any = {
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
              if (table === schema.customers) return opts.customerRow ?? null;
              if (table === schema.wishlists) return opts.existingItem ?? null;
              return null;
            }),
            all: vi.fn(async () => {
              if (table === schema.wishlists) return opts.relationalRows ?? [];
              if (table === schema.products) {
                return [
                  { id: 'p1', title: 'Sober Chair', slug: 'sober-chair', status: 'published' },
                  { id: 'p2', title: 'Sober Table', slug: 'sober-table', status: 'published' },
                  { id: 'p4', title: 'Sober Sofa', slug: 'sober-sofa', status: 'published' },
                  { id: 'p5', title: 'Sober Lamp', slug: 'sober-lamp', status: 'published' },
                ];
              }
              if (table === schema.priceListItems) {
                return [
                  { product_id: 'p1', price: 4500000 },
                  { product_id: 'p2', price: 8900000 },
                ];
              }
              if (table === schema.inventoryLevels) {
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
    insert: vi.fn(() => ({ values: insertValues })),
    delete: vi.fn(() => ({ where: () => ({ run: deleteRun }) })),
    update: vi.fn(() => ({ set: () => ({ where: () => ({ run: updateRun }) }) })),
    getSelectCalls: () => selectCalls,
    insertValues,
    deleteRun,
    updateRun,
  };

  return db;
}

describe('WishlistService (Relational wishlists table + Legacy fallback)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('uses constant 5 batched queries from relational wishlists table for 5 items and omits deleted products', async () => {
    const db = makeWishlistMockDb({
      relationalRows: ['p1', 'p2', 'p3', 'p4', 'p5'].map((pid, idx) => ({
        id: `wl_${idx}`,
        product_id: pid,
        created_at: '2026-11-28T00:00:00Z',
      })),
    });

    const items = await WishlistService.getWishlist(db, 'cust_1');

    expect(db.getSelectCalls()).toBe(5);
    expect(items.map((i: any) => i.product_id)).toEqual(['p1', 'p2', 'p4', 'p5']);
    expect(items[0].wishlist_id).toBe('wl_0');
    expect(items[0].product.in_stock).toBe(true);
    expect(items[0].product.prices.price).toBe(4500000);
    expect(items[1].product.in_stock).toBe(false);
  });

  it('falls back to legacy customers.metafields_json when relational wishlists table has no rows', async () => {
    const db = makeWishlistMockDb({
      relationalRows: [],
      customerRow: { metafields_json: JSON.stringify({ wishlist: ['p1', 'p2', 'p3', 'p4', 'p5'] }) },
    });

    const items = await WishlistService.getWishlist(db, 'cust_legacy');
    expect(db.getSelectCalls()).toBe(6);
    expect(items.map((i: any) => i.product_id)).toEqual(['p1', 'p2', 'p4', 'p5']);
  });

  it('addItem inserts into wishlists idempotently without duplicating existing item', async () => {
    const dbNew = makeWishlistMockDb({ customerRow: { id: 'cust_1' }, existingItem: null });
    const created = await WishlistService.addItem(dbNew, 'cust_1', 'p1');
    expect(created.product_id).toBe('p1');
    expect(dbNew.insertValues).toHaveBeenCalledTimes(1);

    const dbExisting = makeWishlistMockDb({ customerRow: { id: 'cust_1' }, existingItem: { id: 'wl_existing' } });
    const reused = await WishlistService.addItem(dbExisting, 'cust_1', 'p1');
    expect(reused.id).toBe('wl_existing');
    expect(dbExisting.insertValues).not.toHaveBeenCalled();
  });

  it('mergeWishlist inserts only non-duplicate items into wishlists table', async () => {
    const db = makeWishlistMockDb({
      customerRow: { id: 'cust_1' },
      relationalRows: [{ id: 'wl_1', product_id: 'p1' }],
    });

    const added = await WishlistService.mergeWishlist(db, 'cust_1', ['p1', 'p2', 'p2', 'p4']);
    expect(added.map((a) => a.product_id)).toEqual(['p2', 'p4']);
    expect(db.insertValues).toHaveBeenCalledTimes(1);
  });

  it('removeItem deletes from relational wishlists table', async () => {
    const db = makeWishlistMockDb({ customerRow: { id: 'cust_1', metafields_json: null } });
    const removed = await WishlistService.removeItem(db, 'cust_1', 'p1');
    expect(removed).toBe(true);
    expect(db.deleteRun).toHaveBeenCalledTimes(1);
  });
});
