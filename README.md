# TanhDev Commerce — Cloudflare Edge E-Commerce Platform

A serverless edge e-commerce monorepo built on **Cloudflare Workers**, **Cloudflare Pages**, **Cloudflare D1**, **KV**, **R2**, **Queues**, and **Durable Objects**, managed with **Turborepo** and **pnpm** workspaces.

## Production Surfaces & Domains

| Surface | Technology | Production URL |
| :--- | :--- | :--- |
| **Storefront UI** | Next.js 16 App Router + Zustand (Cloudflare Pages) | `https://aura-shop.tanhdev.com` |
| **Public API** | Hono v4 on Cloudflare Workers + Durable Objects | `https://api-shop.tanhdev.com` |
| **Admin UI** | Vite + React 19 SPA (Cloudflare Pages) | `https://admin.tanhdev.com` |
| **Admin API** | Hono v4 on Cloudflare Workers + Zero Trust RBAC | `https://admin.tanhdev.com/api/*` |

## Monorepo Architecture

### Applications (`apps/`)
- `apps/storefront-ui`: Public storefront covering product catalog, search, flash sales, cart, checkout, customer portal (profile, addresses, loyalty, orders, TOTP 2FA), blog/events, guest order tracking, and COD landing pages.
- `apps/admin-ui`: Internal management SPA with 15 tabs (Overview, Orders, Products, Categories, Customers, CMS, Team, Promotions, Promotion Rules, Flash Sales, Landing Pages, Landing Leads, Review Moderation, Audit Logs, Settings).
- `apps/public-api`: Public REST API Worker, Stripe & Carrier webhook ingress, Queue consumers (`ecommerce-events-prod`, `stripe-webhook-prod`, `carrier-webhook-prod`), 3 Cron triggers (`*/5 * * * *`, `0 * * * *`, `0 0 * * *`), SEO sitemaps/RSS/Merchant feeds, and the `InventoryLockManagerDO` Durable Object host.
- `apps/admin-api`: Back-office Worker protected by Cloudflare Access Zero Trust JWT verification and `requireRole` RBAC (`superadmin`, `manager`, `support`, `editor`), plus DLQ persistence to `failed_jobs`.

### Packages (`packages/`)
- `packages/database`: Drizzle ORM schema (`src/schema.ts`), 24 D1 SQL migrations (`migrations/`), PBKDF2/JWT/TOTP utilities (`src/auth.ts`, `src/totp.ts`), and seed scripts.
- `packages/core-services`: Domain services and repositories (`OrderService`, `InventoryService`, `InventoryRepository`, `InventoryLockManagerDO`, `PaymentService`, `PromotionEngine`, `PromotionRulesEngine`, `FlashSaleService`, `LoyaltyService`, `RmaService`, `FulfillmentService`, `CartService`, `CatalogService`, `ProductService`, `WishlistService`, `CacheService`).
- `packages/contract`: Shared Zod + `@hono/zod-openapi` schemas, canonical order status transition table (`ALLOWED_ORDER_TRANSITIONS`), and OpenAPI 3.0 spec generator (`openapi.json`).
- `packages/shared-routes`: Shared Hono routers (`customerRouter`, `mediaRouter`, `featureFlagsRoute`) and Cloudflare rate-limit middleware mounted by API Workers.

### Generated Mobile SDKs (`sdks/`)
- `sdks/dart/`: Auto-generated Dart/Flutter client from `packages/contract/openapi.json`.
- `sdks/swift/`: Auto-generated Swift 5 iOS client from `packages/contract/openapi.json`.

## Cloudflare Bindings Overview

- **D1 Database:** `ecommerce-db` (`DB` binding)
- **KV Namespace:** `CACHE_KV` (catalog generation cache, shipping estimate cache, feature flags)
- **R2 Buckets:** `PRODUCTS_R2` (`e-commerce`), `CMS_R2` (`cms`), `SHIPPING_LABELS_R2` (`shipping-labels`)
- **Queues & DLQs:** `EVENT_QUEUE` (`ecommerce-events-prod`), `CART_RECOVERY_QUEUE` (`cart-recovery-queue-prod`), `STRIPE_WEBHOOK_QUEUE` (`stripe-webhook-prod`), `CARRIER_WEBHOOK_QUEUE` (`carrier-webhook-prod`), plus `*-dlq` consumers on `admin-api`
- **Durable Objects:** `INVENTORY_DO` (`InventoryLockManagerDO`, sharded per `inventory:<locationId>`)
- **Rate Limiters:** `AUTH_RATE_LIMITER`, `REVIEW_RATE_LIMITER`, `CHECKOUT_RATE_LIMITER`, `LEADS_RATE_LIMITER`

## Machine & API Discovery Endpoints

| Endpoint | Format / Standard | Purpose |
| :--- | :--- | :--- |
| `https://aura-shop.tanhdev.com/auth.md` | Markdown (`# Auth.md`) | Authentication & registration discovery document |
| `https://aura-shop.tanhdev.com/llms.txt` | Markdown | Curated storefront & public API summary for crawlers |
| `https://aura-shop.tanhdev.com/.well-known/api-catalog` | RFC 9727 (`application/linkset+json`) | Storefront-origin API catalog linkset |
| `https://aura-shop.tanhdev.com/.well-known/agent-card.json` | A2A v1.0 (`application/json`) | Public read-only capability card |
| `https://aura-shop.tanhdev.com/.well-known/ai-catalog.json` | Typed JSON index | Umbrella index of discovery artifacts |
| `https://api-shop.tanhdev.com/.well-known/api-catalog` | RFC 9727 (`application/linkset+json`) | Worker-origin API catalog linkset |
| `https://api-shop.tanhdev.com/openapi.json` | OpenAPI 3.0 (`application/openapi+json`) | Public API OpenAPI specification |
| `https://aura-shop.tanhdev.com/robots.txt` | Text + `Content-Signal` | Crawl rules, AI content signals, sitemap index pointer |
| `https://aura-shop.tanhdev.com/sitemap.xml` | XML Sitemap Index | Proxied dynamic sitemaps for products, categories, posts, pages |

## Development Setup

### Prerequisites
- Node.js 22+ (CI runs Node 24)
- `pnpm` 9.1.0+
- Cloudflare Wrangler CLI
- Stripe CLI (optional, for local webhook forwarding)

### Common Commands
```bash
# Install dependencies
pnpm install

# Start all local dev servers
pnpm dev

# Run verification checks
pnpm --filter @ecommerce/core-services typecheck
pnpm --filter @ecommerce/core-services test
pnpm --filter public-api test
pnpm --filter admin-api test
pnpm --filter @ecommerce/contract test
pnpm run lint

# Regenerate OpenAPI specification
pnpm --filter @ecommerce/contract build:openapi
```

### Required Secrets & Environment Variables
Never commit `.dev.vars`, `.env`, or secret values. Configure local variables in `apps/public-api/.dev.vars` (copied from `apps/public-api/.dev.vars.example`) and `apps/admin-api/.dev.vars`, and production secrets via `wrangler secret put <NAME>`:

- `public-api`: `JWT_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `CARRIER_WEBHOOK_SECRET`, `RESEND_API_KEY`, `TURNSTILE_SECRET_KEY`, `PARTNER_API_KEYS`
- `admin-api`: `STRIPE_SECRET_KEY` (plus Cloudflare Access `TEAM_DOMAIN` and `AUDIENCE_TAG` in `wrangler.toml`)
- `storefront-ui`: `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (public site key only)
