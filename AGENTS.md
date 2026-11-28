# Repository Engineering Rules — `cloudflare-ecommerce`

Mandatory repo-local rules for all engineers and agents working inside `cloudflare-ecommerce`. These rules supplement the workspace root `AGENTS.md`.

## 1. Architecture & Package Boundaries
- **Database (`packages/database`):** Sole migration folder (`migrations/0000`–`0024`). Never rename or renumber an already-applied `.sql` migration file (Cloudflare D1 tracks applied migrations by filename).
- **Schema Drift Awareness (`DEBT-013`):** Until `DEBT-013` is closed, `packages/core-services/src/local-schema.ts` extends `packages/database/src/schema.ts` for runtime tables/columns (`promotions`, `promotionRules`, `promotionUsages`, `flashSales`, `flashSaleItems`, `returns`, `returnItems`, `refunds`, `loyaltyLedgers`, extended `customers`/`carts`/`orders`/`orderItems`). Never assume `database/src/schema.ts` alone reflects all columns without checking `migrations/`.
- **Core Services (`packages/core-services`):** Encapsulates business logic (`OrderService`, `InventoryService`, `InventoryRepository`, `PaymentService`, `PromotionRulesEngine`, `FlashSaleService`, `RmaService`, `LoyaltyService`). Route handlers must delegate domain rules here rather than duplicating SQL/state checks.
- **Contracts (`packages/contract`):** Single source of truth for Zod DTOs, `ORDER_STATUSES`, and `ALLOWED_ORDER_TRANSITIONS` (`canTransitionOrder`). Any public contract change requires regenerating `packages/contract/openapi.json` via `pnpm --filter @ecommerce/contract build:openapi`.
- **Shared Routes (`packages/shared-routes`):** Shared Hono routers (`customerRouter`, `mediaRouter`, `featureFlagsRoute`, `rateLimit`, `requireCustomer`).

## 2. Critical Invariants (Do Not Violate)
1. **Inventory Durable Object Routing (`CF-01`):** Always pass full Worker `env` (`c.env`, which includes `INVENTORY_DO` and `DB`) to `InventoryRepository` and `OrderService` — never pass `c.env.DB` alone, or DO write-through and D1 state will split-brain.
2. **Location-Scoped Inventory (`DEBT-008`):** Every inventory deduction, restock, and reservation query MUST qualify `location_id`.
3. **Price & Currency Integrity (`BIZ-01`, `TA-03`):** Do not trust client-supplied prices or `customer_id`. Always resolve authoritative prices from `pl_base`/`pl_sale`/active promotions/flash sales on the server and verify currency units before calling any payment gateway.
4. **Fail-Closed Auth & Secrets:** Never add hardcoded fallback JWT secrets. `JWT_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `CARRIER_WEBHOOK_SECRET`, and `TURNSTILE_SECRET_KEY` must fail closed in non-local environments. Never commit `.env` or `.dev.vars`.
5. **Restricted Trust Zones:** Changes touching Auth (`customer-auth.ts`, `admin-api/src/middleware/auth.ts`), Checkout, Payment/Webhooks, Inventory DO, or RMA require covering unit/integration tests and explicit human review.

## 3. Agent Discovery & Domain Standards
- **Live Domains Only:** Use only `https://aura-shop.tanhdev.com` (Storefront), `https://api-shop.tanhdev.com` (Public API), and `https://admin.tanhdev.com` (Admin). Never embed placeholder/dummy domains or secrets in docs, OpenAPI specs, or `.well-known` discovery files.
- **Discovery Contracts:** Keep `apps/storefront-ui/public/auth.md` (exact `# Auth.md` H1, no UTF-8 BOM), `llms.txt`, `.well-known/api-catalog` (RFC 9727, no `.json` extension), `.well-known/agent-card.json` (A2A v1.0, no `agent.json` references), `.well-known/ai-catalog.json`, `_headers`, and `apps/public-api/src/routes/seo.ts` synchronized.

## 4. Mandatory Local Verification Before Done
Run relevant checks before reporting completion (and never commit, push, or deploy without explicit user approval):
- `pnpm --filter @ecommerce/contract test`
- `pnpm --filter @ecommerce/core-services typecheck && pnpm --filter @ecommerce/core-services test`
- `pnpm --filter public-api test && pnpm --filter public-api lint`
- `pnpm --filter admin-api test && pnpm --filter admin-api lint`

## 5. Active Plans & Registers
- Master Remediation Plan: [`plan/2026-11-master-remediation-plan.md`](plan/2026-11-master-remediation-plan.md)
- Coordination Plan: [`plan/coordination-plan-2026-11.json`](plan/coordination-plan-2026-11.json)
- Debt Register: [`plan/debt-register.json`](plan/debt-register.json)
