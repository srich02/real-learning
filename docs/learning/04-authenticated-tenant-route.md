# Learning Log 04: Authenticated tenant route

## Delivered

A protected usage-metering endpoint now joins the full request security chain:

```text
HTTP-only session cookie
→ authenticated user
→ tenant slug resolution
→ RLS-scoped membership validation
→ role authorization
→ tenant-scoped idempotent usage write
```

## Tenant slug directory

Tenant records are RLS-protected, but requests commonly identify a tenant using a readable slug such as `acme`. A normal runtime role should not receive unrestricted access to the tenant table merely to resolve that slug.

Migration `20260810060000_add_tenant_directory_function` adds `resolve_tenant_slug()`, a narrow `SECURITY DEFINER` SQL function that returns only the tenant ID for one valid slug. `src/lib/tenant-directory.ts` calls it with a parameterized Prisma raw query.

The function must be owned by the privileged migration/provisioning role in production. It is intentionally narrower than granting direct table reads.

## Protected endpoint

```text
POST /api/tenants/[slug]/usage-events
```

It requires a valid login session and an `OWNER` or `ADMIN` membership for the selected tenant.

Request body:

```json
{
  "eventType": "FEATURE_USAGE",
  "feature": "report-export",
  "quantity": 1,
  "idempotencyKey": "client-generated-unique-key",
  "metadata": { "source": "web" }
}
```

Responses:

| Status | Meaning |
| --- | --- |
| `401` | No valid session |
| `404` | Invalid tenant slug |
| `403` | User lacks tenant membership or required role |
| `400` | Invalid request data |
| `200` | Usage event accepted |

The endpoint uses Prisma `upsert` with the existing `(tenantId, idempotencyKey)` unique constraint. Retrying an identical request returns the existing event rather than double-metering it.

## Local test sequence

```bash
# Start the app after migration and seed.
bun run dev

# Log in; copy the Set-Cookie value from the response.
curl -i -X POST http://localhost:3000/api/auth/login \
  -H "content-type: application/json" \
  -d '{"email":"anna@example.test","password":"Learn123!"}'

# Send an admin-authorized, idempotent usage event.
curl -X POST http://localhost:3000/api/tenants/acme/usage-events \
  -H "content-type: application/json" \
  -H "Cookie: real_learning_session=PASTE_COOKIE_VALUE" \
  -d '{"eventType":"FEATURE_USAGE","feature":"report-export","quantity":1,"idempotencyKey":"demo-report-export-001","metadata":{"source":"curl"}}'
```

Anna is an Acme `ADMIN`, so this succeeds. Vincent is an Acme `VIEWER`, so the same usage write returns `403`.

## Validation

```text
Migration applied
6 tests passed
ESLint passed
TypeScript passed
Production build passed
```
