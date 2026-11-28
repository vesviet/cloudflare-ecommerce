# Agent Discovery Deployment Plan — `aura-shop.tanhdev.com` & `api-shop.tanhdev.com`

## Context
- Target domain: `https://aura-shop.tanhdev.com` (Storefront UI on Cloudflare Pages) and `https://api-shop.tanhdev.com` (Public API Worker)
- Sprint or ticket ref: `plan/coordination-plan-2026-11.json` (`phase-3-agent-discovery-assets`, `phase-4-openapi-and-seo-discovery`)
- Scanner: `isitagentready.com` (and local RFC/schema compliance checks)
- Previous scan score: Not yet scanned (baseline pre-deployment audit)

## Protocol Discovery Status
- `/auth.md`: Authored at `apps/storefront-ui/public/auth.md` (`# Auth.md` H1, contains `"agentic registration"`, live `tanhdev.com` URLs only, zero secrets; documents existing customer auth endpoints and notes dedicated OAuth 2.1/CIMD agent registration is gated on Security Engineer approval).
- `/.well-known/oauth-protected-resource` (RFC 9728): Not implemented (deferred pending Security Engineer OAuth 2.1 scope review).
- `/.well-known/oauth-authorization-server` (RFC 8414 + CIMD): Not implemented (deferred pending Security Engineer OAuth 2.1 + PKCE `S256` + CIMD policy approval).
- `/.well-known/api-catalog` (RFC 9727): Authored at `apps/storefront-ui/public/.well-known/api-catalog` (no `.json` extension) and exposed dynamically on `apps/public-api/src/routes/seo.ts` with `Content-Type: application/linkset+json`, `ETag`, and `Access-Control-Allow-Origin: *`.
- `/.well-known/agent-card.json` (A2A v1.0) & `/.well-known/ai-catalog.json`: Authored at `apps/storefront-ui/public/.well-known/agent-card.json` (A2A 1.0 read-only public capabilities; unsigned until JCS+JWS signing key lifecycle is provisioned) and `apps/storefront-ui/public/.well-known/ai-catalog.json` (umbrella typed index).
- `/.well-known/mcp-server-card` / `/.well-known/mcp/server-card.json` + MCP Registry `server.json`: Not implemented (this repository does not expose an MCP server).
- `/.well-known/http-message-signatures-directory` (Web Bot Auth RFC 9421): Not implemented (deferred to Cloudflare Engineer edge-signing configuration).

## Commerce Standards
- x402 v2 (`PAYMENT-REQUIRED` / `PAYMENT-SIGNATURE` / `PAYMENT-RESPONSE`): not implemented (planned post-Wave 1 after VN payment gateway & checkout hardening)
- MPP (Machine Payments Protocol): not implemented (planned post-Wave 1 after VN payment gateway & checkout hardening)
- UCP (Universal Commerce Protocol, `/.well-known/ucp`): not implemented (planned post-Wave 1 after checkout/pricing unification)
- ACP (Agentic Commerce Protocol REST endpoints): not implemented (planned post-Wave 1 after checkout/auth hardening)
- AP2 (Agent Payments Protocol mandates): not implemented (planned post-Wave 1; requires HITL mandate controls)

## Discoverability
- RFC 8288 `Link` headers configured: yes — declared in `apps/storefront-ui/public/_headers` for `/` (`rel="api-catalog"`, `rel="agent-card"`, `rel="describedby"`).
- `Accept: text/markdown` negotiation (`Vary: Accept`): no — static `/auth.md` and `/llms.txt` are served as `text/markdown; charset=utf-8`; dynamic HTML-to-Markdown negotiation on product/CMS routes is deferred to Cloudflare Engineer / `@opennextjs/cloudflare` migration (`DEBT-022`).
- Content Signals (`robots.txt`) & `/llms.txt`: yes — `Content-Signal: ai-train=no, search=yes, ai-input=yes` added in `apps/public-api/src/routes/seo.ts`, and `/llms.txt` authored at `apps/storefront-ui/public/llms.txt`.
- DNS-AID configured: no — requires Cloudflare DNS TXT record approval.
- Bot access control (`robots.txt`): allows required public catalog/content crawlers; disallows `/checkout`, `/my-account`, `/dashboard`.

## Scanner Validation Log
- Validation run at: 2026-11-28 (local structural, RFC 9727, A2A 1.0, OpenAPI, and Vitest route checks; live `isitagentready.com` external scan requires production deploy).
- Score: Local pre-deploy checks verified; live `19/19` external score pending production deploy & Security/Cloudflare follow-ups.
- Failing / deferred checks: RFC 9728 / RFC 8414 OAuth metadata, JCS+JWS Agent Card signing, Web Bot Auth RFC 9421, `Accept: text/markdown` dynamic negotiation, and Agentic Commerce endpoints (`x402 v2`, `UCP`, `ACP`, `AP2`).

## Escalations
- Security Engineer (OAuth scopes, credentials): Required before enabling `POST /agent/identity` OAuth 2.1 + PKCE `S256` + CIMD registration, RFC 9728/8414 metadata, or provisioning JCS+JWS signing keys for `agent-card.json`.
- Cloudflare Engineer (header injection, DNS): Verify `apps/storefront-ui/public/_headers` is emitted into `.vercel/output/static/_headers` during Pages builds, configure edge `Accept: text/markdown` / Web Bot Auth / DNS-AID if prioritized, and emit `contracts/schemas/edge-deployment-spec.json`.
- DevOps (production deploy approval): Pending explicit user confirmation (`deploy.yml` applies on `main` push).

## Residual Risk
- Open issues not yet resolved: Live `curl -I` / `isitagentready.com` verification cannot run until changes are deployed to `aura-shop.tanhdev.com` and `api-shop.tanhdev.com`; `agent-card.json` is currently unsigned until Security Engineer provisions an asymmetric signing key and JWKS rotation policy.
- Next scan scheduled: Immediately after post-Wave 0 staging/production deployment.
