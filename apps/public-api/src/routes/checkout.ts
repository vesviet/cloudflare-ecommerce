import { Hono } from 'hono'
import { createDb, schema, signJWT } from '@ecommerce/database'
import { and, eq, lt, inArray } from 'drizzle-orm'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import { CheckoutSchema, DEFAULT_LOCATION_ID } from '@ecommerce/contract'
import { InventoryService, PaymentService, OrderService, FlashSaleService } from '@ecommerce/core-services'
import { rateLimit, clientIp, resolveOptionalCustomer, type RateLimiter } from '@ecommerce/shared-routes'
import { verifyTurnstile } from '../utils/turnstile'
import { getSetting } from '../utils/settingsCache'

type Bindings = {
  DB: D1Database
  CACHE_KV: KVNamespace
  INVENTORY_DO?: DurableObjectNamespace
  STRIPE_SECRET_KEY?: string
  STOREFRONT_URL: string
  TURNSTILE_SECRET_KEY?: string
  JWT_SECRET?: string
  ENVIRONMENT?: string
  CHECKOUT_RATE_LIMITER?: RateLimiter
}

// Storefront policy: uniform free shipping (0 VND).
const FREE_SHIPPING_FEE_VND = 0

const checkout = new Hono<{ Bindings: Bindings }>()

// GET /api/checkout/shipping-estimate?postcode=<code>
checkout.get('/shipping-estimate', (c) => {
  return c.json({
    success: true,
    shipping_fee_cents: FREE_SHIPPING_FEE_VND,
    shipping_fee_display: `${FREE_SHIPPING_FEE_VND.toLocaleString('vi-VN')} ₫`,
    zone: 'free-shipping',
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/checkout/validate-prices
// Batch price validation — replaces N+1 sequential fetches on the checkout page.
// Handles both simple products and variable products (variations).
// ─────────────────────────────────────────────────────────────────────────────
const ValidatePricesSchema = z.object({
  items: z.array(z.object({
    id: z.string(),          // variation_id or product_id (CartItem.id)
    product_id: z.string(),  // always the parent product_id
  })).min(1).max(50),
})

checkout.post('/validate-prices', zValidator('json', ValidatePricesSchema), async (c) => {
  try {
    const { items } = c.req.valid('json')
    const db = createDb(c.env.DB)

    // Collect all variation_ids and product_ids to query in one batch
    const allIds = [...new Set(items.flatMap(i => [i.id, i.product_id]))]

    // Batch fetch base-list prices from price_list_items (ignores VIP/wholesale/inactive lists)
    const priceRows = await db
      .select({
        product_id: schema.priceListItems.product_id,
        price: schema.priceListItems.price,
      })
      .from(schema.priceListItems)
      .innerJoin(schema.priceLists, eq(schema.priceListItems.price_list_id, schema.priceLists.id))
      .where(and(
        inArray(schema.priceListItems.product_id, allIds),
        eq(schema.priceLists.type, 'base')
      ))
      .all()

    const priceMap = new Map(priceRows.map(r => [r.product_id, r.price]))

    const updates: Array<{ id: string; price: number; changed: boolean }> = []
    for (const item of items) {
      // Look up variation_id first, then fall back to product_id (simple products)
      const serverPrice = priceMap.get(item.id) ?? priceMap.get(item.product_id)
      if (serverPrice !== undefined && serverPrice !== null) {
        updates.push({ id: item.id, price: serverPrice, changed: false })
      }
    }

    return c.json({ success: true, updates })
  } catch (err: any) {
    console.error('[Checkout] validate-prices error:', err)
    return c.json({ success: false, error: 'Price validation failed' }, 500)
  }
})

// Runs after zValidator so the identity comes from the already-validated payload.
const limitCheckout = rateLimit({
  binding: 'CHECKOUT_RATE_LIMITER',
  scope: 'checkout-create',
  key: (c) => {
    const body = c.req.valid('json' as never) as { email?: string } | undefined
    return body?.email || clientIp(c)
  },
  message: 'Too many checkout attempts. Please wait a moment and try again.',
})

checkout.post('/', zValidator('json', CheckoutSchema), limitCheckout, async (c) => {
  try {
    const body = c.req.valid('json')
    const {
      items, affiliate_id, address, guest_address, selected_address_id,
      shipping_address_json, billing_address_json,
      email, utm_source, utm_medium, utm_campaign,
      accepts_marketing, coupon_code, location_id, turnstileToken,
      payment_method = 'cod', redeem_points, b2b_company, b2b_vat_id,
    } = body
    const locationId = location_id || DEFAULT_LOCATION_ID;

    // Server-side Turnstile verification (parity with landing-page leads):
    // any token value a client can send is a value an attacker can send.
    const turnstile = await verifyTurnstile(c.env.TURNSTILE_SECRET_KEY, turnstileToken, {
      environment: c.env.ENVIRONMENT,
      remoteIp: c.req.header('CF-Connecting-IP'),
    })
    if (!turnstile.ok) {
      return c.json({ success: false, error: turnstile.message }, turnstile.status)
    }

    // Derive customer identity exclusively from the signed cookie, never from body.customer_id.
    const customerSession = await resolveOptionalCustomer(c)
    if (
      customerSession.status === 'unauthorized' ||
      customerSession.status === 'forbidden' ||
      customerSession.status === 'error'
    ) {
      return c.json({ success: false, error: customerSession.error }, customerSession.httpStatus)
    }
    const authenticatedCustomerId = customerSession.status === 'authenticated'
      ? customerSession.customerId
      : undefined

    const db = createDb(c.env.DB)

    const rawIdempotencyKey = c.req.header('idempotency-key') || c.req.header('Idempotency-Key')
    const idempotencyKey = rawIdempotencyKey ? rawIdempotencyKey.trim() : null
    const nowUnix = Math.floor(Date.now() / 1000)
    const ttlSeconds = 86400

    if (idempotencyKey) {
      await db.delete(schema.checkoutIdempotency)
        .where(lt(schema.checkoutIdempotency.expires_at, nowUnix))

      const existingRecord = await db.select()
        .from(schema.checkoutIdempotency)
        .where(eq(schema.checkoutIdempotency.key, idempotencyKey))
        .get()

      if (existingRecord) {
        if (existingRecord.status === 'completed' && existingRecord.response_json) {
          return c.json(JSON.parse(existingRecord.response_json), 200)
        }
        if (existingRecord.status === 'processing') {
          return c.json({
            success: false,
            error: 'A checkout operation with this Idempotency-Key is currently processing.'
          }, 409)
        }
      }

      const orderIdForClaim = crypto.randomUUID()
      const insertResult = await db.insert(schema.checkoutIdempotency)
        .values({
          key: idempotencyKey,
          order_id: orderIdForClaim,
          status: 'processing',
          expires_at: nowUnix + ttlSeconds,
        })
        .onConflictDoNothing()

      const changes = (insertResult as any)?.meta?.changes ?? (insertResult as any)?.changes
      if (changes === 0) {
        const recheckRecord = await db.select()
          .from(schema.checkoutIdempotency)
          .where(eq(schema.checkoutIdempotency.key, idempotencyKey))
          .get()

        if (recheckRecord?.status === 'completed' && recheckRecord.response_json) {
          return c.json(JSON.parse(recheckRecord.response_json), 200)
        }

        return c.json({
          success: false,
          error: 'A checkout operation with this Idempotency-Key is currently processing.'
        }, 409)
      }
    }

    // Feature flag 'checkout-v2' check removed; V2 checkout pipeline is permanent.

    if (!items || items.length === 0) {
      if (idempotencyKey) {
        await db.delete(schema.checkoutIdempotency).where(eq(schema.checkoutIdempotency.key, idempotencyKey))
      }
      return c.json({ success: false, error: 'Cart is empty' }, 400)
    }

    let stripeCustomerId: string | undefined
    let customer: any = null
    if (authenticatedCustomerId) {
      customer = await db.select()
        .from(schema.customers)
        .where(eq(schema.customers.id, authenticatedCustomerId))
        .get()
      if (customer) stripeCustomerId = customer.stripe_customer_id ?? undefined
    }

    const effectiveEmail = email || customer?.email
    if (!authenticatedCustomerId && (!effectiveEmail || !effectiveEmail.includes('@'))) {
      if (idempotencyKey) {
        await db.delete(schema.checkoutIdempotency).where(eq(schema.checkoutIdempotency.key, idempotencyKey))
      }
      return c.json({ success: false, error: 'A valid email address is required for guest checkout' }, 400)
    }

    const effectiveRedeemPoints = authenticatedCustomerId && redeem_points ? redeem_points : 0
    const baseShippingCents = FREE_SHIPPING_FEE_VND

    let validItems: any[] = [];
    let subTotal = 0;
    let discountAmount = 0;
    let appliedCouponId: string | null | undefined;
    let shippingFeeCents = baseShippingCents;
    let taxAmountCents = 0;
    let totalAmountCents = 0;
    let loyaltyPointsApplied = 0;
    let appliedRules: any[] = [];
    const flashLocks: Array<{ itemId: string; quantity: number }> = [];

    try {
      const normalizedItems = (items || []).map((item: any) => ({
        ...item,
        variation_id: item.variation_id || item.id,
        id: item.id || item.variation_id,
      }));
      const invRes = await InventoryService.validateAndReserveInventory(db, normalizedItems, locationId);
      validItems = invRes.validItems;
      subTotal = invRes.subTotal;

      // Flash-sale pricing replaces list price and is isolated from promotion rules.
      const flashProductIds = validItems.map((i: any) => i.variation_id || i.id || i.productId);
      const flashMap = await FlashSaleService.getActiveFlashPricing(db, flashProductIds);
      const excludeProductIds: string[] = [];
      if (flashMap.size > 0) {
        for (const vi of validItems) {
          const pid = vi.variation_id || vi.id || vi.productId;
          const fp = flashMap.get(pid);
          if (fp && fp.price < Number(vi.price) && fp.left > 0) {
            const cappedQty = fp.left !== Number.POSITIVE_INFINITY
              ? Math.min(vi.quantity, Math.floor(fp.left))
              : vi.quantity;
            if (cappedQty <= 0) continue;
            vi.quantity = cappedQty;
            vi.price = fp.price;
            vi._isFlashSale = 1;
            vi._flashSaleItemId = fp.itemId;
            flashLocks.push({ itemId: fp.itemId, quantity: cappedQty });
            excludeProductIds.push(pid);
          }
        }
        if (excludeProductIds.length > 0) {
          subTotal = validItems.reduce((s: number, i: any) => s + i.price * i.quantity, 0);
        }
      }

      const pricingRes = await PaymentService.calculatePricing(
        db, subTotal, authenticatedCustomerId, coupon_code, baseShippingCents,
        effectiveRedeemPoints,
        validItems.map((i: any) => ({
          product_id: i.variation_id || i.id || i.productId,
          quantity: i.quantity,
          price: i.price
        })),
        excludeProductIds.length > 0 ? excludeProductIds : undefined,
        effectiveEmail
      );
      discountAmount = pricingRes.discountAmount;
      appliedCouponId = pricingRes.appliedCouponId;
      shippingFeeCents = pricingRes.shippingFeeCents;
      taxAmountCents = pricingRes.taxAmountCents;
      totalAmountCents = pricingRes.totalAmountCents;
      loyaltyPointsApplied = pricingRes.loyaltyPointsApplied || 0;
      appliedRules = (pricingRes as any).appliedRules || [];
    } catch (valErr: any) {
      console.error(`[Checkout] Validation/Pricing failed:`, valErr.message);
      if (idempotencyKey) {
        await db.delete(schema.checkoutIdempotency).where(eq(schema.checkoutIdempotency.key, idempotencyKey))
      }
      return c.json({ success: false, error: valErr.message || 'Inventory allocation failed.' }, 400);
    }

    let resolvedShippingAddress = shipping_address_json || guest_address || address
    if (!resolvedShippingAddress && authenticatedCustomerId && selected_address_id && schema.customerAddresses) {
      const savedAddress = await db.select()
        .from(schema.customerAddresses)
        .where(and(
          eq(schema.customerAddresses.id, selected_address_id),
          eq(schema.customerAddresses.customer_id, authenticatedCustomerId)
        ))
        .get()
      if (savedAddress) {
        resolvedShippingAddress = savedAddress
      }
    }

    const resolvedBillingAddress = billing_address_json || (
      (b2b_company || b2b_vat_id)
        ? { is_b2b: true, company_name: b2b_company || null, vat_id: b2b_vat_id || null }
        : undefined
    )

    let orderId = crypto.randomUUID()
    if (idempotencyKey) {
      const claimedRecord = await db.select()
        .from(schema.checkoutIdempotency)
        .where(eq(schema.checkoutIdempotency.key, idempotencyKey))
        .get()
      if (!claimedRecord?.order_id) {
        throw new Error('Checkout idempotency claim is unavailable')
      }
      orderId = claimedRecord.order_id
    }

    const attributionQueries = authenticatedCustomerId
      ? OrderService.getUpdateCustomerAttributionQueries(
          db, customer, authenticatedCustomerId, utm_source, utm_medium, utm_campaign, affiliate_id, accepts_marketing
        )
      : [];
    if (attributionQueries.length > 0) {
      await db.batch(attributionQueries as any);
    }

    let initialStatus: 'pending_payment' | 'pending' | 'confirmed' = 'pending_payment';
    if (payment_method === 'cod') {
      const isCodEnabled = await getSetting(db, 'enable-cod-orders', true);
      initialStatus = isCodEnabled ? 'confirmed' : 'pending';
    } else if (payment_method === 'bank_transfer') {
      initialStatus = 'pending';
    }

    // Process Checkout via Two-Phase Commit Orchestrator
    try {
      await OrderService.processCheckout(db, c.env, {
        orderId,
        customerId: authenticatedCustomerId,
        email: effectiveEmail,
        totalAmount: totalAmountCents,
        shippingFeeCents,
        affiliateId: affiliate_id,
        utmSource: utm_source,
        utmMedium: utm_medium,
        utmCampaign: utm_campaign,
        shippingAddressJson: resolvedShippingAddress,
        billingAddressJson: resolvedBillingAddress,
        shippingLinesJson: [{ method: 'free_shipping', amount: shippingFeeCents, payment_method }],
        validItems,
        discountAmount,
        appliedCouponId,
        appliedRules,
        flashLocks,
        loyaltyPointsApplied,
        locationId,
        initialStatus,
      });
    } catch (orderErr: any) {
      console.error(`[Checkout] Order creation/inventory failed for ${orderId}:`, orderErr.message);
      if (idempotencyKey) {
        await db.delete(schema.checkoutIdempotency).where(eq(schema.checkoutIdempotency.key, idempotencyKey))
      }
      return c.json({ success: false, error: orderErr.message || 'Inventory allocation failed.' }, 400);
    }

    // Signed receipt token so /checkout/success renders order details without exposing IDs.
    let orderToken: string | undefined
    if (c.env.JWT_SECRET) {
      try {
        orderToken = await signJWT({ scope: 'order-receipt', order_id: orderId }, c.env.JWT_SECRET)
      } catch (tokErr) {
        console.error('[Checkout] Failed to sign order receipt token:', tokErr)
      }
    }

    // Domestic VND paths (COD & Bank Transfer) finalize synchronously without Stripe.
    if (payment_method === 'cod' || payment_method === 'bank_transfer') {
      const responsePayload: Record<string, unknown> = {
        success: true,
        order_id: orderId,
        payment_method,
        order_status: initialStatus,
      }
      if (orderToken) responsePayload.order_token = orderToken
      if (payment_method === 'bank_transfer') {
        responsePayload.bank_transfer = {
          amount: totalAmountCents,
          currency: 'VND',
          reference: orderId.replace(/-/g, '').slice(0, 8).toUpperCase(),
        }
      }

      if (idempotencyKey) {
        await db.update(schema.checkoutIdempotency)
          .set({
            status: 'completed',
            response_json: JSON.stringify(responsePayload),
          })
          .where(eq(schema.checkoutIdempotency.key, idempotencyKey))
      }

      return c.json(responsePayload)
    }

    if (!c.env.STRIPE_SECRET_KEY) {
      await OrderService.cancelOrderAndRestock(db, c.env, orderId);
      if (idempotencyKey) {
        await db.delete(schema.checkoutIdempotency).where(eq(schema.checkoutIdempotency.key, idempotencyKey))
      }
      return c.json({ success: false, error: 'Stripe payment gateway is not configured' }, 503)
    }

    // Inventory is locked. Create Stripe VND Session.
    try {
      const session = await PaymentService.createStripeSession(
        c.env.STRIPE_SECRET_KEY,
        c.env.STOREFRONT_URL || 'http://localhost:3000',
        orderId,
        validItems,
        subTotal,
        discountAmount,
        shippingFeeCents,
        taxAmountCents || 0,
        effectiveEmail,
        stripeCustomerId,
        {
          affiliate_id: affiliate_id || '',
          utm_source: utm_source || '',
          utm_medium: utm_medium || '',
          utm_campaign: utm_campaign || ''
        }
      );

      await db
        .update(schema.orders)
        .set({ session_id: session.id })
        .where(eq(schema.orders.id, orderId))

      const responsePayload: Record<string, unknown> = {
        success: true,
        order_id: orderId,
        payment_method: 'stripe',
        checkout_url: session.url,
      }
      if (orderToken) responsePayload.order_token = orderToken

      if (idempotencyKey) {
        await db.update(schema.checkoutIdempotency)
          .set({
            status: 'completed',
            response_json: JSON.stringify(responsePayload),
          })
          .where(eq(schema.checkoutIdempotency.key, idempotencyKey))
      }

      return c.json(responsePayload)
    } catch (stripeErr: any) {
      console.error(`[Checkout] Stripe session creation failed for order ${orderId}:`, stripeErr.message)

      c.executionCtx.waitUntil(OrderService.cancelOrderAndRestock(db, c.env, orderId));

      if (idempotencyKey) {
        await db.delete(schema.checkoutIdempotency).where(eq(schema.checkoutIdempotency.key, idempotencyKey))
      }

      return c.json({ success: false, error: 'Payment gateway error. Please try again.' }, 500)
    }
  } catch (err: any) {
    console.error('[Checkout Error]', err)
    return c.json({ success: false, error: 'Internal checkout error' }, 500)
  }
})

export default checkout
