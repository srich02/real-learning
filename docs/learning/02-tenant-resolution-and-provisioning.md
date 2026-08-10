# Learning Log 02: Tenant resolution and local provisioning

## Goal

Complete the first usable vertical slice of the multi-tenant foundation:

- create local demonstration tenants and memberships;
- resolve a verified user plus selected tenant into an `ActiveTenant` context;
- enforce tenant isolation during the membership lookup using PostgreSQL RLS;
- provide a local-only screen for inspecting the result;
- make database lifecycle commands repeatable with Bun scripts.

## Tenant resolution

File: `src/lib/active-tenant.ts`

`getActiveTenant(userId, tenantId)` is the bridge between future authentication and authorization.

```text
verified session user ID + selected tenant ID
→ set transaction-local app.tenant_id
→ find Membership by the composite tenantId/userId key
→ return ActiveTenant or reject access
```

The database schema declares this composite key:

```prisma
@@unique([tenantId, userId])
```

That means Prisma can use one indexed lookup:

```ts
tx.membership.findUnique({
  where: { tenantId_userId: { tenantId, userId } },
});
```

A successful result is copied into this intentionally small, trusted context:

```ts
{
  tenantId: membership.tenantId,
  userId: membership.userId,
  role: membership.role,
}
```

Do not accept this object directly from a browser request. The `userId` must eventually come from a validated session, and the membership role must come from PostgreSQL.

## Access-denied errors

`TenantAccessDeniedError` is a dedicated error type. It currently represents all tenant-resolution denial cases:

- missing user ID;
- missing tenant ID;
- tenant does not exist;
- user does not belong to the requested tenant.

Using one public error prevents membership enumeration: an external caller cannot learn which part of the lookup failed. Future API route handling will translate this error into HTTP `403` without exposing database details.

## RLS and the apparent tenant-selection loop

The memberships table has tenant RLS. A request may choose a tenant ID, so how can it retrieve a membership before access is established?

1. The app starts a transaction with `withTenant(requestedTenantId)`.
2. `withTenant()` executes `set_config('app.tenant_id', tenantId, true)`.
3. PostgreSQL restricts the query to rows belonging to that one tenant.
4. The application additionally queries the authenticated user ID.
5. No matching membership means access is denied.

The requested tenant ID is not considered proof of access. It merely chooses the RLS scope in which the authenticated user’s membership is checked.

## Provisioning service

File: `src/lib/provisioning.ts`

`provisionTenant()` validates input with Zod, creates a `Tenant`, creates or reuses its owner `User`, and creates the first `OWNER` membership in one transaction.

The slug validator accepts only lowercase DNS-like slugs:

```text
acme
acme-eu
customer-2026
```

It rejects whitespace, uppercase letters, and malformed separators. This makes tenant URLs, identifiers, and future subdomain routing predictable.

### Production boundary

Tenant provisioning is deliberately not a normal tenant-scoped operation. The runtime application database role should be subject to RLS and should not have `BYPASSRLS`. Production provisioning must instead run through a protected admin workflow or separate provisioning role.

The local PostgreSQL `postgres` superuser is used only for development setup and seed data.

## Development seed data

File: `prisma/seed.ts`

The idempotent seed script creates:

| Tenant | User | Role |
| --- | --- | --- |
| Acme Corporation (`acme`) | Anna Admin (`anna@example.test`) | `ADMIN` |
| Acme Corporation (`acme`) | Vincent Viewer (`vincent@example.test`) | `VIEWER` |
| Globex Corporation (`globex`) | Anna Admin (`anna@example.test`) | `OWNER` |

It also inserts one idempotent Acme usage event. The script uses `upsert`, so it can safely be run repeatedly without duplicating records.

Run it with:

```bash
bun run db:seed
```

## Development tenant viewer

File: `src/app/dev/tenant-context/page.tsx`

This is intentionally a development-only learning tool. It resolves a user email and tenant slug, calls `getActiveTenant()`, and displays the resulting trusted context.

After seeding, run the app and open:

```text
/dev/tenant-context?email=anna@example.test&tenant=acme
```

Expected role: `ADMIN`.

Try this second tenant:

```text
/dev/tenant-context?email=anna@example.test&tenant=globex
```

Expected role: `OWNER`.

Try Vincent with Globex to see the access-denied path:

```text
/dev/tenant-context?email=vincent@example.test&tenant=globex
```

The route returns `404` in production. It must never be treated as a real authentication mechanism because the email query parameter is untrusted.

## New scripts and test setup

`package.json` now includes:

```bash
bun run db:generate  # regenerate Prisma client
bun run db:migrate   # apply committed migrations
bun run db:seed      # create/update local demo records
bun run test         # run Vitest once
```

Vitest was configured in `vitest.config.mts` to:

- load local environment variables for database-aware imports;
- resolve the project `@/` path alias exactly like Next.js.

## Tests and validation

Added unit tests for invalid tenant-resolution inputs. They verify empty IDs are rejected before a database query is attempted.

Current results:

```text
6 tests passed
ESLint passed
TypeScript passed
Production Next.js build passed
Seed script completed successfully
```

## Next milestone

Add real session authentication and make `getActiveTenant()` consume the session identity rather than a development-only query parameter. That milestone will establish the boundary required before adding OAuth/OIDC, SAML, and SCIM.
