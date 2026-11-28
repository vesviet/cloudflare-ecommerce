import { Hono } from 'hono'
import Stripe from 'stripe'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import { secretEquals } from '../utils/secretCompare'

type Bindings = {
  STRIPE_WEBHOOK_QUEUE?: Queue
  CARRIER_WEBHOOK_QUEUE?: Queue
  STRIPE_SECRET_KEY: string
  STRIPE_WEBHOOK_SECRET: string
  CARRIER_WEBHOOK_SECRET: string
}

const webhook = new Hono<{ Bindings: Bindings }>()

webhook.post('/stripe', async (c) => {
  const rawBody = await c.req.text()
  const signature = c.req.header('Stripe-Signature')

  if (!signature) {
    return c.json({ error: 'Missing Stripe-Signature header' }, 400)
  }

  const stripe = new Stripe(c.env.STRIPE_SECRET_KEY, { apiVersion: '2024-06-20' as any })
  let event: Stripe.Event

  try {
    event = await stripe.webhooks.constructEventAsync(
      rawBody,
      signature,
      c.env.STRIPE_WEBHOOK_SECRET,
    )
  } catch (err) {
    console.error('[Webhook] Stripe signature verification failed:', err)
    return c.json({ error: 'Invalid Stripe signature' }, 400)
  }

  if (!c.env.STRIPE_WEBHOOK_QUEUE) {
    console.error('[Webhook] STRIPE_WEBHOOK_QUEUE binding missing')
    return c.json({ error: 'Webhook queue unavailable' }, 503)
  }

  await c.env.STRIPE_WEBHOOK_QUEUE.send(event)
  return c.json({ received: true })
})

const CarrierWebhookSchema = z.object({
  order_id: z.string(),
  status: z.string(),
  carrier_name: z.string().optional(),
  tracking_number: z.string().optional()
});

webhook.post('/carrier', zValidator('json', CarrierWebhookSchema), async (c) => {
  const carrierSecret = c.req.header('X-Carrier-Webhook-Secret')
  if (!secretEquals(carrierSecret, c.env.CARRIER_WEBHOOK_SECRET)) {
    console.warn('[Webhook] Carrier webhook: unauthorized request')
    return c.json({ error: 'Unauthorized' }, 401)
  }

  const payload = c.req.valid('json')

  if (!c.env.CARRIER_WEBHOOK_QUEUE) {
    console.error('[Webhook] CARRIER_WEBHOOK_QUEUE binding missing')
    return c.json({ error: 'Webhook queue unavailable' }, 503)
  }

  await c.env.CARRIER_WEBHOOK_QUEUE.send(payload)
  return c.json({ received: true })
})

export default webhook
