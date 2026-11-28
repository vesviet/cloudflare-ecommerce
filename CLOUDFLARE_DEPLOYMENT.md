# Cloudflare Deployment Runbook

GitHub Actions (`.github/workflows/deploy.yml`) is the **single source of truth** for building, migrating, and deploying this monorepo to Cloudflare.

> **Do not enable Cloudflare Dashboard Git Integration** on the Workers or Pages projects while `.github/workflows/deploy.yml` is active. Running both simultaneously causes duplicate builds, competing D1 migrations, and deployment races.

---

## 1. Live Cloudflare Resource Inventory

| Component | Package / Filter | Cloudflare Resource Name | Production Domain / Route |
| :--- | :--- | :--- | :--- |
| **D1 Database** | `packages/database` | `ecommerce-db` | Bound as `DB` on both Workers |
| **KV Namespace** | `CACHE_KV` | `CACHE_KV` | Catalog, shipping, and settings cache |
| **R2 Buckets** | `PRODUCTS_R2`, `CMS_R2`, `SHIPPING_LABELS_R2` | `e-commerce`, `cms`, `shipping-labels` | Served via `/media/*` and label proxy |
| **Public API Worker** | `public-api` (`apps/public-api`) | `public-api-worker` | `api-shop.tanhdev.com` |
| **Admin API Worker** | `admin-api` (`apps/admin-api`) | `admin-api-worker` | `admin.tanhdev.com/api/*` |
| **Storefront Pages** | `storefront-ui` (`apps/storefront-ui`) | `ecommerce-storefront-ui` | `https://aura-shop.tanhdev.com` |
| **Admin UI Pages** | `admin-ui` (`apps/admin-ui`) | `ecommerce-admin-ui` | `https://admin.tanhdev.com` |

---

## 2. CI/CD Pipeline Flow (`.github/workflows/deploy.yml`)

1. **`quality-gates` (Mandatory Gate):** Runs `pnpm install --frozen-lockfile`, `pnpm run lint`, `pnpm --filter @ecommerce/core-services typecheck`, `pnpm test`, `pnpm audit --prod --audit-level high`, and Trivy filesystem scan (`CRITICAL,HIGH`).
2. **`deploy-workers` (Requires `quality-gates`):**
   - Applies pending D1 migrations: `pnpm --filter public-api exec wrangler d1 migrations apply ecommerce-db --remote`
   - Deploys `public-api` Worker (`public-api-worker`) — hosts `InventoryLockManagerDO`
   - Deploys `admin-api` Worker (`admin-api-worker`) — binds `INVENTORY_DO` with `script_name = "public-api-worker"`
3. **`deploy-pages` (Requires `quality-gates`, `deploy-workers`):**
   - Builds `admin-ui` (`VITE_API_URL=https://admin.tanhdev.com/api`) and deploys `apps/admin-ui/dist` to `ecommerce-admin-ui`
   - Builds `storefront-ui` (`pnpm --filter storefront-ui run build:pages`) and deploys `.vercel/output/static` to `ecommerce-storefront-ui`
   - Generates SPDX SBOM (`sbom.spdx.json`)

### SDK Pipeline (`.github/workflows/openapi-sdk.yml`)
When `packages/contract/src/**` changes on `main`, CI regenerates `packages/contract/openapi.json`, builds `sdks/dart` and `sdks/swift`, and opens a pull request on `auto/sdk-update`.

---

## 3. Pre-Migration Safety & D1 Time Travel

Never rename or renumber an already-applied migration file in `packages/database/migrations/` (D1 tracks applied migrations by filename; renaming replays DDL).

Before applying remote migrations or running manual SQL maintenance:
```bash
# Inspect current D1 Time Travel bookmark before migration
pnpm --filter public-api exec wrangler d1 time-travel info ecommerce-db

# Verify local migrations first
pnpm --filter public-api exec wrangler d1 migrations apply ecommerce-db --local
```

---

## 4. Secrets Provisioning (`wrangler secret put`)

Set production secrets out-of-band via Wrangler CLI or GitHub Environment `CLOUDFLARE` secrets — never in `wrangler.toml` or git-tracked files:

### `public-api` (`apps/public-api`)
- `JWT_SECRET`
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `CARRIER_WEBHOOK_SECRET`
- `RESEND_API_KEY`
- `TURNSTILE_SECRET_KEY`
- `PARTNER_API_KEYS`

### `admin-api` (`apps/admin-api`)
- `STRIPE_SECRET_KEY`
- Verify `TEAM_DOMAIN` and `AUDIENCE_TAG` in `apps/admin-api/wrangler.toml` match Cloudflare Zero Trust Access.

### GitHub Actions Environment (`CLOUDFLARE`)
- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

---

## 5. Manual CLI Deploy (Emergency Use Only)

Deploy `public-api` before `admin-api` whenever Durable Object exports change:

```bash
# 1. Checkpoint D1 Time Travel bookmark
pnpm --filter public-api exec wrangler d1 time-travel info ecommerce-db

# 2. Apply migrations and deploy Workers
pnpm --filter public-api exec wrangler d1 migrations apply ecommerce-db --remote
pnpm --filter public-api run deploy
pnpm --filter admin-api run deploy

# 3. Build and deploy Pages
VITE_API_URL=https://admin.tanhdev.com/api pnpm --filter admin-ui run build
pnpm --filter admin-ui exec wrangler pages deploy dist --project-name ecommerce-admin-ui

pnpm --filter storefront-ui run build:pages
pnpm --filter storefront-ui exec wrangler pages deploy .vercel/output/static --project-name ecommerce-storefront-ui
```

---

## 6. Post-Deploy Smoke Tests

```bash
# Worker health & catalog
curl -fsS https://api-shop.tanhdev.com/
curl -fsS https://api-shop.tanhdev.com/api/products | head -c 300

# API Discovery & SEO endpoints
curl -fsSI https://api-shop.tanhdev.com/.well-known/api-catalog
curl -fsS https://api-shop.tanhdev.com/openapi.json | head -c 300
curl -fsS https://aura-shop.tanhdev.com/robots.txt
curl -fsS https://aura-shop.tanhdev.com/auth.md | head -n 5
curl -fsSI https://aura-shop.tanhdev.com/.well-known/api-catalog
curl -fsS https://aura-shop.tanhdev.com/.well-known/agent-card.json | head -c 300

# Admin API must reject unauthenticated requests (expect 403)
curl -s -o /dev/null -w "%{http_code}\n" https://admin.tanhdev.com/api/me
```

---

## 7. Rollback Procedure

```bash
# List recent Worker deployments and roll back immediately
pnpm --filter public-api exec wrangler deployments list
pnpm --filter public-api exec wrangler rollback

pnpm --filter admin-api exec wrangler deployments list
pnpm --filter admin-api exec wrangler rollback
```

For D1 schema or data incidents, restore to the pre-migration Time Travel bookmark captured in Section 3 using `wrangler d1 time-travel restore ecommerce-db --bookmark=<BOOKMARK>` after stopping writes.
