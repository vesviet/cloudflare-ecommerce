import { and, eq, inArray } from 'drizzle-orm';
import { schema } from '@ecommerce/database';
import { FlashSaleService } from './flash-sale.service';
import { PromotionRulesEngine, getActiveCatalogRules } from './promotion.rules.engine';

export interface BaseSalePriceEntry {
  basePrice: number;
  salePrice: number | null;
  effectivePrice: number;
}

export interface EffectivePriceEntry extends BaseSalePriceEntry {
  source: 'flash_sale' | 'catalog_rule' | 'sale_list' | 'base_list';
  flashItemId?: string;
  flashLeft?: number;
}

export class PriceResolutionService {
  /**
   * Resolves base ('base') and sale ('sale') list prices for product/variation IDs.
   * Effective price uses salePrice when strictly lower than basePrice.
   */
  static async resolveBaseAndSalePrices(
    db: any,
    productIds: string[]
  ): Promise<Map<string, BaseSalePriceEntry>> {
    const result = new Map<string, BaseSalePriceEntry>();
    const uniqueIds = [...new Set(productIds.filter(Boolean))];
    if (uniqueIds.length === 0) return result;

    const rows = await db
      .select({
        product_id: schema.priceListItems.product_id,
        price: schema.priceListItems.price,
        list_type: schema.priceLists.type,
      })
      .from(schema.priceListItems)
      .innerJoin(schema.priceLists, eq(schema.priceListItems.price_list_id, schema.priceLists.id))
      .where(
        and(
          inArray(schema.priceListItems.product_id, uniqueIds),
          inArray(schema.priceLists.type, ['base', 'sale'])
        )
      )
      .all();

    const buckets = new Map<string, { basePrice?: number; salePrice?: number }>();
    for (const row of rows || []) {
      if (!row?.product_id || row.price == null) continue;
      const entry = buckets.get(row.product_id) ?? {};
      const price = Number(row.price);
      if (row.list_type === 'sale') {
        entry.salePrice = entry.salePrice !== undefined ? Math.min(entry.salePrice, price) : price;
      } else {
        entry.basePrice = entry.basePrice !== undefined ? entry.basePrice : price;
      }
      buckets.set(row.product_id, entry);
    }

    for (const [productId, bucket] of buckets.entries()) {
      const basePrice = bucket.basePrice ?? bucket.salePrice ?? 0;
      const salePrice = bucket.salePrice ?? null;
      const effectivePrice =
        salePrice !== null && salePrice < basePrice ? salePrice : basePrice;
      result.set(productId, { basePrice, salePrice, effectivePrice });
    }

    return result;
  }

  /**
   * Single-source price waterfall aligned with CatalogService:
   * Flash Sale -> active catalog_rule -> sale price list -> base price list.
   */
  static async resolveEffectivePrices(
    db: any,
    productIds: string[]
  ): Promise<Map<string, EffectivePriceEntry>> {
    const uniqueIds = [...new Set(productIds.filter(Boolean))];
    const baseSaleMap = await this.resolveBaseAndSalePrices(db, uniqueIds);
    const result = new Map<string, EffectivePriceEntry>();
    if (uniqueIds.length === 0 || baseSaleMap.size === 0) return result;

    let flashMap = new Map<string, { price: number; itemId: string; left: number; endsAt: number | null }>();
    try {
      flashMap = await FlashSaleService.getActiveFlashPricing(db, uniqueIds);
    } catch {
      flashMap = new Map();
    }

    const needsRules = uniqueIds.some((id) => !flashMap.has(id));
    let rules: any[] = [];
    if (needsRules) {
      try {
        rules = await getActiveCatalogRules(db);
      } catch {
        rules = [];
      }
    }

    for (const [productId, baseSale] of baseSaleMap.entries()) {
      const flash = flashMap.get(productId);
      if (flash && flash.price < baseSale.effectivePrice && flash.left > 0) {
        result.set(productId, {
          ...baseSale,
          effectivePrice: flash.price,
          source: 'flash_sale',
          flashItemId: flash.itemId,
          flashLeft: flash.left,
        });
        continue;
      }

      if (rules.length > 0 && baseSale.basePrice > 0) {
        const promo = await PromotionRulesEngine.resolveCatalogPrice(
          db,
          productId,
          null,
          baseSale.basePrice,
          rules
        );
        if (promo && promo.promoted_price < baseSale.effectivePrice) {
          result.set(productId, {
            ...baseSale,
            effectivePrice: promo.promoted_price,
            source: 'catalog_rule',
          });
          continue;
        }
      }

      result.set(productId, {
        ...baseSale,
        source:
          baseSale.salePrice !== null && baseSale.salePrice < baseSale.basePrice
            ? 'sale_list'
            : 'base_list',
      });
    }

    return result;
  }
}
