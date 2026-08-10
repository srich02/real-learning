# Learning Log 01: Tenant authorization primitives

## Goal

Build and test the smallest reusable authorization layer for a multi-tenant SaaS application. This layer answers one question:

> Is the signed-in user allowed to perform an operation that requires one of these roles in the active tenant?

This is application-level authorization. It is separate from, and complementary to, PostgreSQL row-level security (RLS).

## Why a tenant context exists

A person can belong to more than one tenant. For example, the same user might be an `ADMIN` at Acme and a `VIEWER` at Globex. Therefore, a role alone is not enough to authorize a request.

The application needs all three values together:

```ts
{
  tenantId: "tenant_acme",
  userId: "user_anna",
  role: "ADMIN",
}
```

This object is the **active tenant context**. Later, it will be created from a real session and a `Membership` database record.

## Database role source of truth

The Prisma schema defines the possible membership roles in `prisma/schema.prisma`:

```prisma
enum MembershipRole {
  OWNER
  ADMIN
  MEMBER
  VIEWER
  BILLING
}
```

We import `MembershipRole` from Prisma's generated client rather than duplicating a TypeScript string union. This makes the schema the single source of truth: if a role changes in the database schema, TypeScript identifies the authorization code that must be reviewed.

## Implementation

File: `src/lib/tenant-context.ts`

```ts
import type { MembershipRole } from "@/generated/prisma/client";

export type ActiveTenant = {
  tenantId: string;
  userId: string;
  role: MembershipRole;
};
```

### `isTenantRole`

```ts
export const isTenantRole = (
  context: ActiveTenant,
  allowedRoles: MembershipRole[],
): boolean => allowedRoles.includes(context.role);
```

This is a pure function:

- It has no database access, network calls, or side effects.
- It compares the active role to the list of permitted roles.
- It returns `true` for an authorized role and `false` otherwise.

Example:

```ts
isTenantRole(context, ["OWNER", "ADMIN"]);
```

An `ADMIN` returns `true`; a `VIEWER` returns `false`.

### `requireRole`

```ts
export function requireRole(
  context: ActiveTenant,
  allowedRoles: MembershipRole[],
): void {
  if (!isTenantRole(context, allowedRoles)) {
    throw new Error(
      `Forbidden: role ${context.role} requires one of ${allowedRoles.join(", ")}`,
    );
  }
}
```

`requireRole` enforces an authorization precondition. It deliberately throws instead of returning a boolean so that protected code cannot continue if the caller forgets to check a result.

Example future route usage:

```ts
requireRole(activeTenant, ["OWNER", "ADMIN"]);

// This line can only run for an owner or administrator.
await updateTenantSettings();
```

For now, it throws a standard `Error`. When API routes are added, we will introduce a dedicated authorization error and map it to an HTTP `403 Forbidden` response without exposing implementation details.

## Tests

File: `src/lib/tenant-context.test.ts`

Vitest was installed as a development dependency and the project test script was added:

```json
{
  "scripts": {
    "test": "vitest run"
  }
}
```

The test suite covers both the allowed and denied branches of both functions:

| Function | Scenario | Expected result |
| --- | --- | --- |
| `isTenantRole` | `ADMIN` allowed as `OWNER` or `ADMIN` | `true` |
| `isTenantRole` | `VIEWER` allowed as `OWNER` or `ADMIN` | `false` |
| `requireRole` | `ADMIN` allowed as `OWNER` or `ADMIN` | Does not throw |
| `requireRole` | `VIEWER` allowed as `OWNER` or `ADMIN` | Throws a forbidden error |

The denied `requireRole` test verifies the actual message as well. This is useful while the error text is part of our developer-facing contract. Once a public API error format exists, tests should prefer asserting a dedicated error class or error code rather than depending on prose.

## Commands used

```bash
# Install the test framework.
bun add -d vitest

# Execute every test once.
bun run test

# Check lint rules.
bun run lint

# Type-check without generating a production build.
bunx tsc --noEmit
```

Latest validation result:

```text
4 tests passed
ESLint passed
TypeScript passed
```

## Security model: two independent layers

A production tenant request will use both controls:

```text
1. Application authorization
   session → membership → ActiveTenant → requireRole()

2. Database authorization
   withTenant(tenantId) → SET LOCAL app.tenant_id → PostgreSQL RLS policy
```

Application authorization decides whether a user is allowed to take an action. PostgreSQL RLS limits which tenant rows the query can see. Using both is defense in depth: an accidental missing `tenantId` condition in application code should not expose another tenant's records.

## What comes next

Build `getActiveTenant()`:

1. accept a verified `userId` and requested `tenantId`;
2. look up the matching `Membership` record;
3. reject missing membership;
4. return an `ActiveTenant` object;
5. later use it before calling `requireRole()` and `withTenant()`.
