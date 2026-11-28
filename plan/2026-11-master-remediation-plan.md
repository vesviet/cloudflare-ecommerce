# Master Remediation & Hardening Plan — `cloudflare-ecommerce` (2026-11)

- **Status:** `NO-GO` for Production Live Traffic (Blast Radius: **Tier 4 — Financial, Inventory & Auth Integrity**)
- **Snapshot Baseline:** Commit `0c217fb` (`main`)
- **Active Coordination Plan:** [`plan/coordination-plan-2026-11.json`](coordination-plan-2026-11.json)
- **Debt Register:** [`plan/debt-register.json`](debt-register.json) (`DEBT-001`..`DEBT-022`)
- **Agent Discovery Plan:** [`plan/agent-discovery-plan.md`](agent-discovery-plan.md)

---

## 1. Executive Summary

A 10-role audit (`product-manager`, `project-manager`, `business-analyst`, `cloudflare-engineer`, `devops-engineer`, `solution-architect`, `technical-architect`, `technical-lead`, `agent-coordinator`, `agent-discovery-engineer`) confirmed that while the monorepo provides broad e-commerce coverage on Cloudflare's edge stack (Workers, Pages, D1, KV, R2, Queues, Durable Objects), rapid feature additions outpaced contract locking and cross-layer integration testing.

Note: Earlier audit documents from July 2026 (`plan/ba-audit-report.md`, `plan/backend-apps-audit-2026-07.md`) are partially superseded by subsequent commits (`9a7fd0e` through `0c217fb`). This document is the consolidated, code-verified baseline.

---

## 2. Verified Findings Register (P0 / P1)

### 2.1 Business Logic & Financial Integrity (`BIZ-*`)
| ID | Sev | Finding & Evidence | Impact |
| :--- | :---: | :--- | :--- |
| **BIZ-01** | **P0** | `apps/public-api/seed.sql` seeds Sober Furniture prices in raw VND (`4500000`) with `pl_base.currency = 'VND'`, while `PaymentService.createStripeSession` (`packages/core-services/src/payment.service.ts`) charges Stripe with `currency: 'usd'` and unscaled `unit_amount`. | 4,500,000 VND is charged as \$45,000 USD; VN market lacks COD/VietQR/VNPay on storefront. |
| **BIZ-02** | **P0** | `apps/storefront-ui/src/app/checkout/page.tsx` does not send `customer_id`, while `apps/public-api/src/routes/checkout.ts` ignores `redeem_points`, `selected_address_id`, `b2b_company`, `b2b_vat_id` and accepts an unverified `customer_id` in the body. | Logged-in customers check out as guests (losing tier/loyalty/addresses); anonymous callers can spoof `customer_id` (IDOR). |
| **BIZ-03** | **P0** | Inventory Split-Brain: `checkout.ts` passes `c.env.DB` (bypassing `INVENTORY_DO`) while Cron/Queue/Webhook pass `env` (using `INVENTORY_DO`); `landing-pages.ts` COD orders hardcode `quantity: 1` and never deduct stock; `admin-api` `/orders/:id/cancel` skips restock; `admin-api` `/store/orders` creates expiring soft-locks without committing deduction. | Silent stock overwrites, overselling on COD/POS, leaked stock on admin cancel. |
| **BIZ-04** | **P0** | Free-Money Exploit Chain: `OrderService.processCheckout` awards `+50,000` referral points before inventory deduction & payment; `RmaService.createReturnRequest` auto-approves & refunds VIPs with no value cap or return inspection and lacks point clawback; no admin RMA endpoint/UI exists for `processRMA`. | Attackers or VIPs can extract uncapped refunds and free referral/loyalty balances. |
| **BIZ-05** | **P1** | Pricing & Promotion Drift: `/shipping-estimate` quotes `3,000`/`5,000` VND while `POST /checkout` charges `999`; `PromotionRulesEngine` never enforces `usage_limit_per_user` or excludes flash-sale amounts from `min_order_amount`; checkout rollback omits `promotion_rules`/`promotion_usages`/flash quota; `validate-prices` & `cart/recover` do not filter `pl_base`. | Incorrect shipping fees, coupon/rule limit leaks, inconsistent discounts. |
| **BIZ-06** | **P1** | `admin-api` `metrics.ts` computes `totalSales` (`processing`, `completed`) differently from `revenue-over-time` (`confirmed`, `processing`, `shipped`, `completed`); `EVENT_QUEUE` has no `ORDER_DELIVERED` handler; `charge.refunded` misses `shipped`. | Conflicting dashboard revenue KPIs and dropped post-delivery events. |

### 2.2 Cloudflare Edge & DevOps (`CF-*`, `OPS-*`)
| ID | Sev | Finding & Evidence | Impact |
| :--- | :---: | :--- | :--- |
| **CF-01** | **P0** | `InventoryLockManagerDO` performs absolute-value D1 write-through (`SET stock_quantity = ?`) inside its serialized queue. | Overwrites direct D1 deductions and caps DO throughput via synchronous D1 RTT. |
| **CF-02** | **P0** | `InventoryLockManagerDO.runInitialization()` loads all `inventory_levels` rows without filtering by `location_id`. | Every location shard duplicates the entire global inventory table on cold start. |
| **CF-03** | **P0** | `storefront-ui` uses deprecated `@cloudflare/next-on-pages` + POSIX symlink hack (`build:pages`) on Next.js 16 and proxies `/api/*` via HTTP `rewrites()`. | Breaks Windows/CI portability, adds double-hop edge latency, risks IP loss on `CF-Connecting-IP`. |
| **CF-04** | **P1** | `webhook.ts` returns `200 { received: true }` if `STRIPE_WEBHOOK_QUEUE` / `CARRIER_WEBHOOK_QUEUE` is missing; Stripe API version differs (`2024-04-10` vs `2024-06-20`). | Silent payment/delivery event loss on misconfigured Worker bindings. |
| **CF-05** | **P1** | `verifyTurnstile` fails open when `TURNSTILE_SECRET_KEY` is unset and skips `remoteip` / `outcome.hostname` checks. | Bot protection silently bypassed if secret missing; cross-domain token replay risk. |
| **CF-06** | **P1** | `shared-routes/src/media.ts` proxies R2 without `Cache-Control`, `caches.default`, or path normalization (`..`). | Uncached R2 reads and Worker CPU invocations per image request. |
| **CF-07** | **P1** | `CacheService.incrementGeneration` uses non-atomic KV integer `+1` with 7-day TTL; `next.config.js` lacks `images.unsplash.com` domain used by `seed.sql`. | Lost cache invalidations under concurrent admin edits and broken `next/image` optimization. |
| **CF-08** | **P1** | `admin-api/wrangler.toml` lacks `nodejs_compat`; both Workers lack `[observability] enabled = true`; `CART_RECOVERY_QUEUE` has no consumer (cron sends sequential emails); `rate-limit.ts` falls back to spoofable `X-Forwarded-For`. | Cron timeout risk, missing edge logs, legacy `[[unsafe.bindings]]` rate limits. |
| **OPS-01** | **P0** | `.github/workflows/deploy.yml` `quality-gates` skips `pnpm run build` and app `typecheck` before running prod D1 migrations and Worker deploys. | Broken UI/Worker builds can leave production partially upgraded after D1 migration. |
| **OPS-02** | **P0** | No `[env.staging]`, no D1 Time Travel pre-migration checkpoint, no manual Prod approval gate, no post-deploy smoke tests, no `wrangler versions` rollback flow. | High blast-radius production deployments with no automated verification or fast rollback. |
| **OPS-03** | **P1** | `anchore/sbom-action@v0` uses mutable tag and never uploads `sbom.spdx.json`; `deploy-pages` uses `pnpm dlx wrangler@3`; `openapi-sdk.yml` installs global unpinned CLI. | Supply chain drift and discarded SBOM audit artifacts. |
| **OPS-04** | **P1** | Severe toolchain drift across workspaces (TS `5.0.4`/`5.5.4`/`5.9.3`/`~6.0.3`, Vitest `2.1.8`/`3.2.7`/`4.1.7`, ESLint `9`/`10`, `drizzle-kit@0.20.17` vs `drizzle-orm@0.45.2`). | Broken `drizzle-kit` on Node 22/24 (`DEBT-013`) and inconsistent compiler behavior. |
| **OPS-05** | **P1** | `Makefile` references wrong D1 name (`e-commerce`), `CLOUDFLARE_DEPLOYMENT.md` conflicts with `deploy.yml` (Dashboard Git vs GH Actions) and uses wrong project/package names. | Operator error causing double-deploy races and broken local setups. |
| **OPS-06** | **P2** | `turbo.json` build omits `env` keys (`VITE_API_URL`, `NEXT_PUBLIC_*`); no correlation `trace_id` or DLQ alerting on `failed_jobs`. | Turbo cache poisoning across environments and silent DLQ accumulation. |

### 2.3 Architecture & Code Quality (`SA-*`, `TA-*`, `TL-*`)
| ID | Sev | Finding & Evidence | Impact |
| :--- | :---: | :--- | :--- |
| **SA-01** | **P0** | Pseudo-2PC in `OrderService.processCheckout`: 6 sequential D1 mutations + sync Stripe HTTP + `waitUntil` rollback without Transactional Outbox or durable Saga. | Zombie locks/orders if Worker crashes or `waitUntil` fails during payment gateway failure. |
| **SA-02** | **P0** | Hard coupling to Stripe SDK across `PaymentService`, `RmaService`, `WebhookProcessor`, and `orders` columns. | Cannot cleanly support VND gateways (VietQR/VNPay/MoMo) or Storefront COD. |
| **SA-03** | **P1** | No bulkhead separation between read-heavy Catalog/Search/Wishlist and write-critical Checkout/Webhooks on single D1 writer. | Heavy catalog/cron traffic contends with checkout latency SLOs. |
| **SA-04** | **P1** | Unscoped PII retention across 7+ tables/JSON blobs, no Right-to-Erasure cascade, unversioned PBKDF2 100k iterations (`auth.ts`). | PDPL VN 91/2025 & GDPR compliance gap and weak password hashing upgrade path. |
| **TA-01** | **P0** | Dual Schema Drift (`DEBT-013`): `CartService` writes `last_active_at`/`abandoned_email_sent_at` via `database/schema.ts` where those columns do not exist; `local-schema.ts` has 9+ tables missing from `schema.ts`. | Runtime errors hidden by `any` typing; `drizzle-kit` cannot generate safe migrations. |
| **TA-02** | **P0** | `requireCustomer` (`customer-auth.ts`) omits `token_version`, customer `status`, and JWT `scope` validation. | Revoked/locked accounts retain API access; scoped tokens (`order-receipt`, `cart-recovery`) risk confusion. |
| **TA-03** | **P0** | Pricing split-brain: `CatalogService` applies Flash Sale -> Catalog Rule -> `pl_sale` -> `pl_base`, while `InventoryService` reads `pl_base` only. | Storefront displays sale prices that revert to full price at checkout. |
| **TA-04** | **P1** | `api-client.ts` calls `api-shop.tanhdev.com` cross-origin without default `credentials: 'include'`, contradicting `next.config.js` same-origin rewrites. | Cookie auth failures under ITP/cross-origin requests. |
| **TA-05** | **P1** | `WishlistService` smuggles data into `customers.metafields_json` ignoring `wishlists` table; `auditMiddleware` hardcodes `entity_type: 'promotion'`. | Lost concurrent wishlist edits and missing audit trails for admin mutations. |
| **TL-01** | **P0** | Pervasive `db: any`, `env: any`, `validItems: any[]` across `packages/core-services`. | Compiler blind to binding mismatches (`c.env.DB` vs `c.env`) and missing columns. |
| **TL-02** | **P0** | `WishlistService.getWishlist` runs `4N+1` D1 queries; `CatalogService.getCatalogItem` omits `deleted_at IS NULL`; `getCatalogList` hardcodes `LIMIT 20` with no pagination. | Severe D1 query budget violation and soft-deleted product exposure. |
| **TL-03** | **P1** | Non-atomic `CartService.syncCart` (`DELETE` + `INSERT` unbatched); `prepareUpsertProduct` hardcodes `status: 'published'`; admin product stock `LIMIT 1` ignores `location_id`. | Cart data loss on transient errors and admin stock/status inaccuracies. |
| **TL-04** | **P1** | `cartStore.ts` duplicates coupon math client-side (`Math.floor` vs `Math.round`) ignoring `PromotionRulesEngine` and Flash Sale isolation. | Client cart totals diverge from server checkout calculation. |

---

## 3. Phased Delivery Roadmap & Vertical Slices

### Current Execution Wave (Docs & Agent Discovery — In Progress)
- **Step 1:** Master Coordination Plan (`plan/coordination-plan-2026-11.json`), Master Remediation Plan, Debt Register (`DEBT-015`..`DEBT-022`).
- **Step 2:** Upgrade `README.md`, `CLOUDFLARE_DEPLOYMENT.md`, `PROJECT.md`, and create `AGENTS.md`.
- **Step 3:** Author `plan/agent-discovery-plan.md` and Storefront static discovery files (`auth.md`, `llms.txt`, `.well-known/api-catalog`, `.well-known/agent-card.json`, `.well-known/ai-catalog.json`, `_headers`).
- **Step 4:** Align `packages/contract` OpenAPI generator (`https://api-shop.tanhdev.com` + live paths) and expose `/.well-known/api-catalog`, `/openapi.json`, and `Content-Signal` `robots.txt` in `apps/public-api`.

### Downstream Engineering Waves (Gated on Business Sign-off)
| Wave / Slice | Scope | Trust Zone | Blast Radius | Target SLO / Exit Gate | Probabilistic Forecast (`P50 / P85 / P95`) |
| :--- | :--- | :---: | :---: | :--- | :---: |
| **Wave 0 (`SL-A2`, `SL-A3`, `SL-A4` core)** | Fix VND/PaymentGatewayPort, auth checkout session binding + IDOR fix, unify DO/D1 + COD inventory, fix Referral/RMA exploits, add CI full build gate | **Restricted** | **Tier 4** | 0 currency mismatch, 0 IDOR, 0 free-money exploit, 100% E2E pass | **5 / 8 / 11 dev-days** *(planning band)* |
| **Wave 1 (`SL-A5` + Parity + Ops)** | Province/weight shipping, `PromotionRulesEngine` per-user limits & rollback, Admin RMA UI, `metrics.ts` parity, `ORDER_DELIVERED` handler, R2 cache, `CART_RECOVERY_QUEUE` consumer, `[env.staging]` + Time Travel backup | **Restricted / Standard** | **Tier 3** | Wishlist $\le 2$ queries, `deleted_at IS NULL` enforced, 100% admin audit logs, Staging smoke tests green | **7 / 11 / 15 dev-days** *(planning band)* |
| **Wave 2 (`SL-A1` + Modernization)** | `DEBT-013` schema singularity + `AppDb`/`InventoryEnv` (`DEBT-015`), `DEBT-014` data normalization, `banners`/`provinces` UI, full OpenAPI + SDK regen, migrate `storefront-ui` to `@opennextjs/cloudflare` (`DEBT-022`), PDPL/GDPR cascade | **Restricted** | **Tier 3–4** | 0 `local-schema.ts`, 0 `db: any`, `drizzle-kit` healthy, Dual-Human Sign-off for D1 migration | **6 / 10 / 14 dev-days** *(planning band)* |

---

## 4. Locked Business Decisions for Wave 0

1. **Market & Payment Gateways (LOCKED):** Pure Vietnam (`VND` — Sober Furniture). Storefront checkout supports **COD** (default) and **Bank Transfer / VietQR** without calling Stripe, while Stripe Checkout uses zero-decimal `vnd` and explicitly rejects raw VND-to-USD mismatches.
2. **Shipping & Tax Policy (LOCKED):** Uniform **Free Shipping (`0 ₫`)** across storefront, `public-api`, and `admin-api`; VAT stays `0` / inclusive.
3. **RMA & Referral Governance (LOCKED):** Disable **all** auto-refunds (both VIP and low-value orders); all RMA requests land as `requested` for Admin approval with a **7-day return eligibility window** and explicit `return_items` tracking. Delay the `+50,000 ₫` referral bonus until `OrderService.completeOrder` and claw back earned/referral points on cancellation or refund.
4. **Execution Priority (LOCKED):** Execute Wave 0 incrementally in 5 validated slices (`Free Ship + VND -> Auth/IDOR -> Inventory DO/D1 + COD -> RMA/Referral + P0 Hardening -> Regression Gate`) with local test/lint verification after every step.
