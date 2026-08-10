# Real Learning development journal

This directory records the architecture decisions, implementation steps, commands, validation results, and security reasoning behind the project. It is intended to be read alongside the source code when revisiting the project.

## Entries

1. [Tenant authorization primitives](./01-tenant-authorization.md)
2. [Tenant resolution and local provisioning](./02-tenant-resolution-and-provisioning.md)
3. [Session authentication](./03-session-authentication.md)
4. [Authenticated tenant route](./04-authenticated-tenant-route.md)
5. [OIDC enterprise SSO foundation](./05-oidc-sso-foundation.md)
6. [Webhook engine foundation](./06-webhook-engine-foundation.md)

## Documentation convention

Each implementation milestone should add or update a learning-log entry with:

- the goal and the underlying concept;
- affected files and why they changed;
- key code excerpts and their behavior;
- tests and validation commands;
- security, operational, or architectural tradeoffs;
- the next logical step.

Never put passwords, API keys, session tokens, or other secrets in these documents. Use `.env.example` with placeholders when configuration needs to be illustrated.
