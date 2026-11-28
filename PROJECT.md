# Project: `cloudflare-ecommerce` (TanhDev Commerce / Aura Store & Sober Furniture)

## 1. Platform Overview
Serverless e-commerce monorepo built on **Cloudflare Workers**, **Cloudflare Pages**, **Cloudflare D1**, **KV**, **R2**, **Queues**, and **Durable Objects**, managed via **Turborepo** and **pnpm**.

- **Storefront (`apps/storefront-ui`):** Next.js 16 + Zustand (`https://aura-shop.tanhdev.com`)
- **Admin Dashboard (`apps/admin-ui`):** Vite + React 19 (`https://admin.tanhdev.com`)
- **Public API (`apps/public-api`):** Hono v4 Worker + `InventoryLockManagerDO` (`https://api-shop.tanhdev.com`)
- **Admin API (`apps/admin-api`):** Hono v4 Worker + Cloudflare Access Zero Trust RBAC (`https://admin.tanhdev.com/api/*`)
- **Shared Packages (`packages/`):** `database`, `core-services`, `contract`, `shared-routes`

## 2. Current Readiness & Active Plans
- **Release Gate:** `NO-GO` for live production traffic until Wave 0 P0 remediation completes (see [`plan/2026-11-master-remediation-plan.md`](plan/2026-11-master-remediation-plan.md)).
- **Master Coordination Graph:** [`plan/coordination-plan-2026-11.json`](plan/coordination-plan-2026-11.json)
- **Agent Discovery Plan:** [`plan/agent-discovery-plan.md`](plan/agent-discovery-plan.md)
- **Technical & Security Debt Register:** [`plan/debt-register.json`](plan/debt-register.json) (`DEBT-001`..`DEBT-022`)
- **ADRs & Runbooks:**
  - [`plan/adr-schema-source-of-truth.md`](plan/adr-schema-source-of-truth.md) (`DEBT-013`)
  - [`plan/adr-inventory-do-sharding.md`](plan/adr-inventory-do-sharding.md) (`DEBT-012`)
  - [`plan/runbook-debt-013-schema-baseline.md`](plan/runbook-debt-013-schema-baseline.md)
  - [`plan/runbook-debt-014-urgency-timestamp-normalization.md`](plan/runbook-debt-014-urgency-timestamp-normalization.md)

## 3. Milestones Roadmap

| Wave | Scope | Status |
| :--- | :--- | :--- |
| **Legacy Baseline (M1–M7)** | Initial checkout refactor, Laravel-parity promotions/flash-sales/reviews/2FA, Sober Furniture seed (`0c217fb`) | Completed (Baseline) |
| **Hardening Step 1–4** | Master coordination plan, debt register `DEBT-015`..`DEBT-022`, docs upgrade, Agent Discovery assets & OpenAPI/SEO alignment | In Progress |
| **Wave 0 (P0 Blockers)** | VND/payment gateway alignment (`BIZ-01`), authenticated checkout & IDOR fix (`BIZ-02`), DO/D1 + COD inventory unification (`BIZ-03`, `CF-01/02`), Referral/RMA exploit closure (`BIZ-04`), CI full-build gate (`OPS-01`) | Blocked on 4 Business Decisions |
| **Wave 1 (Parity & Ops)** | Province/weight shipping, `PromotionRulesEngine` per-user limits & rollback, Admin RMA UI, `metrics.ts` parity, R2 cache, `CART_RECOVERY_QUEUE` consumer, Staging + Time Travel | Planned |
| **Wave 2 (Architecture)** | `DEBT-013` schema singularity, `AppDb`/`InventoryEnv` typing (`DEBT-015`), `DEBT-014` normalization, `@opennextjs/cloudflare` migration (`DEBT-022`), full SDK regen | Planned |
