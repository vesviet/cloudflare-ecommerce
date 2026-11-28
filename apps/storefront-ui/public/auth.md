# Auth.md

This service supports customer authentication and prepares future agentic registration discovery for AI agent clients interacting with TanhDev Commerce (`https://aura-shop.tanhdev.com` and `https://api-shop.tanhdev.com`).

## Current Authentication Surface

Public customer authentication and session endpoints are hosted on `https://api-shop.tanhdev.com`:

- `POST https://api-shop.tanhdev.com/api/auth/register` — Register a customer account (email + password, optional referral code and profile metadata)
- `POST https://api-shop.tanhdev.com/api/auth/login` — Authenticate with email/password (returns `aura_token` HttpOnly cookie; enforces brute-force lockout and optional TOTP 2FA)
- `POST https://api-shop.tanhdev.com/api/auth/forgot-password` — Request a password reset email token
- `POST https://api-shop.tanhdev.com/api/auth/reset-password` — Reset password using a valid recovery token
- `GET https://api-shop.tanhdev.com/api/customer/me` — Retrieve the authenticated customer profile (requires valid `aura_token` session)

## Agentic Registration Posture

Dedicated autonomous agent registration endpoints (`POST /agent/identity`) and OAuth 2.1 with PKCE `S256` + Client ID Metadata Document (CIMD) flows are currently disabled pending Security Engineer scope approval. Public agent clients should restrict access to read-only discovery, catalog browsing, and guest order-tracking endpoints.

## Discovery & API Metadata

- API Catalog (RFC 9727): `https://aura-shop.tanhdev.com/.well-known/api-catalog`
- Worker API Catalog (RFC 9727): `https://api-shop.tanhdev.com/.well-known/api-catalog`
- OpenAPI 3.0 Specification: `https://api-shop.tanhdev.com/openapi.json`
- A2A Agent Card (v1.0): `https://aura-shop.tanhdev.com/.well-known/agent-card.json`
- AI Catalog Index: `https://aura-shop.tanhdev.com/.well-known/ai-catalog.json`
- LLM Guide: `https://aura-shop.tanhdev.com/llms.txt`
