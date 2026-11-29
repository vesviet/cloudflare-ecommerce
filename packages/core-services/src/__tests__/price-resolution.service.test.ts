import { describe, it, expect, vi } from 'vitest';
import { PriceResolutionService } from '../price-resolution.service';
import { schema } from '@ecommerce/database';

function makePriceDb(opts: {
  priceRows?: any[];
  flashRows?: any[];
  catalogRules?: any[];
} = {}) {
  const db: any = {
    select: vi.fn(() => ({
      from: vi.fn((table: any) => ({
        innerJoin: vi.fn(() => ({
          where: vi.fn(() => ({
            all: vi.fn(async () => {
              if (table === schema.priceListItems) return opts.priceRows ?? [];
              if (table === schema.flashSaleItems) return opts.flashRows ?? [];
              return [];
            }),
          })),
        })),
        where: vi.fn(() => ({
          orderBy: vi.fn(() => ({
            all: vi.fn(async () => (table === schema.promotionRules ? (opts.catalogRules ?? []) : [])),
          })),
          all: vi.fn(async () => (table === schema.promotionRules ? (opts.catalogRules ?? []) : [])),
        })),
      })),
    })),
  };
  return db;
}

describe('PriceResolutionService (Single-Source Waterfall)', () => {
  it('prefers sale list price over base price and ignores unrelated lists', async () => {
    const db = makePriceDb({
      priceRows: [
        { product_id: 'p1', price: 2000000, list_type: 'base' },
        { product_id: 'p1', price: 1500000, list_type: 'sale' },
        { product_id: 'p2', price: 900000, list_type: 'base' },
      ],
    });

    const map = await PriceResolutionService.resolveBaseAndSalePrices(db, ['p1', 'p2']);
    expect(map.get('p1')).toEqual({ basePrice: 2000000, salePrice: 1500000, effectivePrice: 1500000 });
    expect(map.get('p2')).toEqual({ basePrice: 900000, salePrice: null, effectivePrice: 900000 });
  });

  it('applies Flash Sale with isolation above catalog rules and sale list', async () => {
    const db = makePriceDb({
      priceRows: [
        { product_id: 'p-flash', price: 1000000, list_type: 'base' },
        { product_id: 'p-flash', price: 850000, list_type: 'sale' },
        { product_id: 'p-rule', price: 1000000, list_type: 'base' },
      ],
      flashRows: [
        { item_id: 'fs-item-1', product_id: 'p-flash', price: 600000, quota: 10, sold_quantity: 2, sale_starts_at: null, sale_ends_at: null },
      ],
      catalogRules: [
        {
          id: 'cr-1',
          name: 'Catalog 20% Off',
          rule_type: 'catalog_rule',
          action_type: 'percentage_with_max_cap',
          action_value: 20,
          status: 'active',
        },
      ],
    });

    const map = await PriceResolutionService.resolveEffectivePrices(db, ['p-flash', 'p-rule']);
    expect(map.get('p-flash')).toMatchObject({
      basePrice: 1000000,
      effectivePrice: 600000,
      source: 'flash_sale',
      flashItemId: 'fs-item-1',
    });
    expect(map.get('p-rule')).toMatchObject({
      basePrice: 1000000,
      effectivePrice: 800000,
      source: 'catalog_rule',
    });
  });
});
