# Runbook: `DEBT-022` — Storefront Migration (`@cloudflare/next-on-pages` → `@opennextjs/cloudflare`)

## 1. Purpose & Trigger
- **Current state:** `apps/storefront-ui` (`next@16.4.6`) builds via deprecated `@cloudflare/next-on-pages` using a POSIX symlink workaround (`ln -s .. apps/storefront-ui`) and proxies `/api/*` via HTTP `rewrites()` to `https://api-shop.tanhdev.com`.
- **Target state:** `apps/storefront-ui` deployed as a Cloudflare Worker + Static Assets using `@opennextjs/cloudflare` with a `PUBLIC_API` Service Binding to `public-api-worker`.
- **Gate:** Maintainer execution required to cut over the Cloudflare custom domain `aura-shop.tanhdev.com` from the Pages project (`ecommerce-storefront-ui`) to the new Worker without downtime.

---

## 2. Preconditions
1. Confirm `main` CI (`Deploy E-Commerce to Cloudflare`) is green and `apps/storefront-ui` passes `pnpm --filter storefront-ui exec tsc --noEmit` and `pnpm --filter storefront-ui build`.
2. Ensure Cloudflare API token in GitHub Secrets (`CLOUDFLARE_API_TOKEN`) holds `Workers Scripts: Edit` and `Zone: DNS/Routes Edit`.
3. Install `@opennextjs/cloudflare` and `wrangler@3` in `apps/storefront-ui` (`pnpm --filter storefront-ui add -D @opennextjs/cloudflare`).

---

## 3. Staging Validation (Workers Dev / Preview)
1. Create `apps/storefront-ui/open-next.config.ts` (standard Cloudflare adapter export) and `apps/storefront-ui/wrangler.toml`:
   - `name = "ecommerce-storefront-worker"`
   - `[assets] directory = ".open-next/assets"`, `binding = "ASSETS"`
   - `main = ".open-next/worker.js"`
   - `compatibility_flags = ["nodejs_compat"]`, `compatibility_date = "2024-09-23"` (or newer)
   - `[[services]] binding = "PUBLIC_API"`, `service = "public-api-worker"`
2. Update `apps/storefront-ui/package.json` scripts:
   - Replace `"build:pages"` with `"build:worker": "opennextjs-cloudflare build"` (eliminating the `ln -s` POSIX symlink hack).
3. Deploy to a staging route / `workers.dev` first and run smoke checks:
   - SSR routes (`/`, `/product/[slug]`, `/cart`, `/checkout`, `/orders`)
   - Same-origin auth cookies (`/api/customer/me`, `/api/checkout`)
   - Static discovery files (`/auth.md`, `/llms.txt`, `/.well-known/agent-card.json`)

---

## 4. Production Cutover (`aura-shop.tanhdev.com`)
1. Deploy `ecommerce-storefront-worker` with `pnpm --filter storefront-ui exec wrangler deploy`.
2. Verify all health/discovery paths against the Worker preview URL.
3. In Cloudflare Dashboard (**Workers & Pages → ecommerce-storefront-ui → Custom Domains**):
   - Remove `aura-shop.tanhdev.com` from Pages project `ecommerce-storefront-ui` and immediately bind `aura-shop.tanhdev.com` as a custom domain route on `ecommerce-storefront-worker` (or add the route in `wrangler.toml` after detaching from Pages).
4. Update `.github/workflows/deploy.yml` `deploy-pages` (rename to `deploy-ui`) to deploy `storefront-ui` via `opennextjs-cloudflare` and re-run `Post-Deploy Smoke Checks`.
5. Keep the Pages project `ecommerce-storefront-ui` intact for 48 hours as warm rollback before removing `@cloudflare/next-on-pages`.

---

## 5. Rollback Procedure
1. Detach `aura-shop.tanhdev.com` custom domain from `ecommerce-storefront-worker`.
2. Re-attach `aura-shop.tanhdev.com` to Pages project `ecommerce-storefront-ui` (latest known good Pages deployment).
3. Verify `curl -I https://aura-shop.tanhdev.com/auth.md` returns `200`.
