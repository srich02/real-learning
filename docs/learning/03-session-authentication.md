# Learning Log 03: Session authentication

## Delivered

A database-backed credential session layer was added as the identity boundary for future tenant authorization and SSO work.

### Schema

The `User` model now has an optional `passwordHash`. The new `Session` model stores:

- a SHA-256 hash of the opaque browser token, never the raw token;
- user relation, expiration, creation time, and last-seen time;
- optional IP address and user-agent metadata for future security monitoring.

Migration: `20260810054646_add_session_authentication`.

### Passwords

`src/lib/password.ts` uses Node's `scrypt` password derivation function with a random 16-byte salt. Stored values have the form:

```text
scrypt$<salt>$<derived-key>
```

Comparison uses `timingSafeEqual` to avoid ordinary early-exit byte comparisons.

### Sessions

`src/lib/session.ts` generates a 32-byte opaque token, stores only its SHA-256 hash, and sets an HTTP-only, same-site-lax cookie with a seven-day expiry. `secure` is enabled automatically in production.

### Routes

| Route | Purpose |
| --- | --- |
| `POST /api/auth/login` | Validates credentials, creates a session, sets cookie |
| `POST /api/auth/logout` | Deletes current session and expires cookie |
| `GET /api/auth/me` | Returns authenticated user or `401` |

Login returns the same `Invalid credentials.` response for malformed credentials, unknown users, and wrong passwords. This reduces account enumeration.

### Local demo

`bun run db:seed` assigns both demo users the local-only password `Learn123!`. This credential is intentionally documented for development data only and must never be used outside local development.

Example login:

```bash
curl -i -X POST http://localhost:3000/api/auth/login \
  -H "content-type: application/json" \
  -d '{"email":"anna@example.test","password":"Learn123!"}'
```

Use the returned cookie with `GET /api/auth/me`.

## Validation

After the migration and seed update:

```text
6 tests passed
ESLint passed
TypeScript passed
Production build passed
```

## Security work still required

This is a foundational local credential flow, not a complete enterprise identity solution. Before Internet exposure, add rate limiting, CSRF strategy for state-changing cookie requests, password reset and verification flows, session rotation, audit events, and an external identity provider. The next enterprise milestone is OIDC/OAuth and then SAML/SCIM.
