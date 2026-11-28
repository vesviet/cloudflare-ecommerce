import { eq, and, ne, sql } from 'drizzle-orm';
import * as localSchema from './local-schema';
import Stripe from 'stripe';
import { OrderService } from './order.service';

export const RETURN_WINDOW_DAYS = 7;

export interface ReturnRequestPayload {
  drizzleDb: any;
  rawD1Db: any;
  orderId: string;
  customerId: string;
  reason: string;
  stripeSecretKey?: string;
  waitUntil?: (promise: Promise<any>) => void;
}

export class RmaService {
  /**
   * Creates a manual-review return request within the 7-day return window
   * and records linked return_items without auto-approving or auto-refunding.
   */
  static async createReturnRequest(payload: ReturnRequestPayload) {
    const { drizzleDb, orderId, customerId, reason } = payload;

    // 1. Validate order existence and customer ownership
    const order = await drizzleDb.select().from(localSchema.orders)
      .where(eq(localSchema.orders.id, orderId))
      .get();

    if (!order || order.customer_id !== customerId) {
      throw new Error('Order not found or access denied');
    }

    // 2. Unified Order Status Validation (accepts completed or delivered)
    if (order.status !== 'completed' && order.status !== 'delivered') {
      throw new Error('Can only request RMA for completed or delivered orders');
    }

    // 3. Enforce 7-day return eligibility window
    const referenceTime = order.updated_at || order.created_at;
    if (referenceTime) {
      const deliveredMs = typeof referenceTime === 'number'
        ? (referenceTime < 1e12 ? referenceTime * 1000 : referenceTime)
        : Date.parse(String(referenceTime));
      if (!Number.isNaN(deliveredMs) && Date.now() - deliveredMs > RETURN_WINDOW_DAYS * 86_400_000) {
        throw new Error(`Return window expired: returns must be requested within ${RETURN_WINDOW_DAYS} days of delivery`);
      }
    }

    // 4. Prevent duplicate active return requests
    const existingReturn = await drizzleDb.select().from(localSchema.returns)
      .where(and(eq(localSchema.returns.order_id, orderId), ne(localSchema.returns.status, 'rejected')))
      .get();

    if (existingReturn) {
      throw new Error('A return request already exists for this order');
    }

    // 5. All RMAs require explicit admin approval before refund/restock.
    const status = 'requested';
    const returnId = `rma_${crypto.randomUUID()}`;

    await drizzleDb.insert(localSchema.returns).values({
      id: returnId,
      order_id: orderId,
      customer_id: customerId,
      status,
      reason,
      refund_amount: order.total_amount,
    }).run();

    // 6. Snapshot order line items into return_items for admin inspection.
    const orderItems = await drizzleDb.select()
      .from(localSchema.orderItems)
      .where(eq(localSchema.orderItems.order_id, orderId))
      .all();

    if (Array.isArray(orderItems)) {
      for (const item of orderItems) {
        if (!item?.id) continue;
        await drizzleDb.insert(localSchema.returnItems).values({
          id: crypto.randomUUID(),
          return_id: returnId,
          order_item_id: item.id,
          quantity: item.quantity ?? 1,
          restock_condition: 'sellable',
        }).run();
      }
    }

    return { returnId, status };
  }

  /**
   * Admin-facing method to process pending returns (approval or rejection)
   */
  static async processRMA(drizzleDb: any, rawD1Db: any, returnId: string, action: 'approve' | 'reject', stripeSecretKey?: string) {
    const returnReq = await drizzleDb.select().from(localSchema.returns)
      .where(eq(localSchema.returns.id, returnId))
      .get();

    if (!returnReq || returnReq.status !== 'requested') {
      throw new Error('Invalid return request or already processed');
    }

    if (action === 'reject') {
      await drizzleDb.update(localSchema.returns)
        .set({ status: 'rejected', updated_at: sql`CURRENT_TIMESTAMP` })
        .where(eq(localSchema.returns.id, returnId))
        .run();
      return { success: true, status: 'rejected' };
    }

    // Process approval
    const order = await drizzleDb.select().from(localSchema.orders)
      .where(eq(localSchema.orders.id, returnReq.order_id))
      .get();

    if (!order) {
      throw new Error('Associated order not found');
    }

    let gatewayRefundId: string | null = null;
    if (order.payment_intent_id && stripeSecretKey) {
      try {
        const stripe = new Stripe(stripeSecretKey, { apiVersion: '2024-06-20' as any });
        
        let paymentIntentId = order.payment_intent_id;
        if (paymentIntentId.startsWith('cs_')) {
          const session = await stripe.checkout.sessions.retrieve(paymentIntentId);
          paymentIntentId = typeof session.payment_intent === 'string'
            ? session.payment_intent
            : session.payment_intent?.id || paymentIntentId;
        }

        const refund = await stripe.refunds.create({
          payment_intent: paymentIntentId,
        });
        gatewayRefundId = refund.id;
      } catch (e: any) {
        throw new Error(`Refund processing failed: ${e.message}`);
      }
    }

    // Insert into refunds table
    const refundId = `ref_${crypto.randomUUID()}`;
    await drizzleDb.insert(localSchema.refunds).values({
      id: refundId,
      order_id: returnReq.order_id,
      return_id: returnId,
      amount: order.total_amount,
      status: 'completed',
      gateway_refund_id: gatewayRefundId,
    }).run();

    // Update return status to refunded
    await drizzleDb.update(localSchema.returns)
      .set({ status: 'refunded', updated_at: sql`CURRENT_TIMESTAMP` })
      .where(eq(localSchema.returns.id, returnId))
      .run();

    // Perform restoration of order and inventory restocking
    await OrderService.refundOrderAndRestock(drizzleDb, rawD1Db, returnReq.order_id, order.status);

    return { success: true, status: 'refunded' };
  }
}
