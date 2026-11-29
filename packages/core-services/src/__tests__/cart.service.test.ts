import { describe, it, expect, vi } from 'vitest';
import { CartService } from '../cart.service';

describe('CartService.syncCart Atomicity', () => {
  it('batches DELETE and INSERT of cart_items in a single atomic batch when db.batch is available', async () => {
    const batchSpy = vi.fn().mockResolvedValue([{ success: true }, { success: true }]);
    const mockDb: any = {
      select: vi.fn(() => ({
        from: () => ({
          where: () => ({
            get: async () => ({ id: 'cart_1', customer_id: 'cust_1', status: 'active' }),
          }),
        }),
      })),
      update: vi.fn(() => ({
        set: () => ({
          where: () => ({ run: vi.fn().mockResolvedValue({ success: true }) }),
        }),
      })),
      delete: vi.fn(() => ({
        where: () => ({ _op: 'delete_cart_items' }),
      })),
      insert: vi.fn(() => ({
        values: () => ({ _op: 'insert_cart_items' }),
      })),
      batch: batchSpy,
    };

    const res = await CartService.syncCart(mockDb, [{ productId: 'prod-1', quantity: 2 }], 'cust_1');
    expect(res).toEqual({ success: true, cartId: 'cart_1' });
    expect(batchSpy).toHaveBeenCalledTimes(1);
    expect(batchSpy).toHaveBeenCalledWith([
      { _op: 'delete_cart_items' },
      { _op: 'insert_cart_items' },
    ]);
  });
});
