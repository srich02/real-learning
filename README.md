# Real Learning

A production-oriented, locally deployed multi-tenant SaaS platform. It is the shared foundation for enterprise SSO, customer integrations, secure RAG, billing, health monitoring, and onboarding projects.

## Stack

- Next.js 16 and TypeScript
- Bun package manager and runtime tooling
- PostgreSQL 18 and Prisma 7
- PostgreSQL row-level security (RLS) for tenant isolation
- Docker Compose and Caddy reverse proxy

## Prerequisites

- Bun 1.3+
- Docker Desktop (for the complete local deployment)
- A copy of `.env` created from `.env.example`

## Local development

The supplied `DATABASE_URL` targets a PostgreSQL server on your host at port 5432.

```bash
bun install
bun run db:migrate
bun run db:seed
bun run dev
```

Open [http://localhost:3000](http://localhost:3000). The readiness probe is available at [http://localhost:3000/api/health](http://localhost:3000/api/health).

## Local Docker deployment

The Compose stack runs PostgreSQL, applies migrations once, runs Next.js, and puts Caddy in front of it.

> The `db` service publishes port 5432. Stop any existing PostgreSQL server using that port before starting the stack, or change the host-side port mapping in `docker-compose.yml`.

```bash
docker compose up --build
```

Open [http://localhost](http://localhost). Stop it with:

```bash
docker compose down
```

Use `docker compose down -v` only when you intentionally want to destroy the local database volume.

## Tenant isolation

`prisma/migrations/` enables and forces RLS on every tenant-owned table. Application code must access tenant data through `withTenant()` from `src/lib/tenant-db.ts`; it starts a transaction and sets PostgreSQL's transaction-local `app.tenant_id` setting before queries run.

Do not query tenant-owned models directly with the shared Prisma client. The runtime database role used outside local development must not have PostgreSQL's `BYPASSRLS` attribute. Tenant provisioning and migrations should use a separate privileged role.

## Current foundation

- `Tenant`, `User`, and `Membership` models with enterprise role definitions
- API-key lifecycle records that store only a secret hash
- Immutable-oriented audit-log schema
- Idempotent usage events for later billing and analytics
- A health endpoint that verifies database connectivity
- Tenant provisioning validation and repeatable local demo data
- A development-only tenant context viewer for learning the resolution flow

## Learning journal

Detailed implementation notes are kept in [`docs/learning/`](./docs/learning/README.md). Each milestone documents the design, code, validation, and security reasoning so it can be revisited later.

## Next milestone

Implement authentication and authorization: tenant resolution, session handling, membership authorization, role checks, and API-key verification.
