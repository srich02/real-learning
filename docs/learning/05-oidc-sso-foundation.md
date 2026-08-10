# Learning Log 05: OIDC enterprise SSO foundation

## Database foundation

Migration `20260810055427_add_oidc_sso_foundation` adds the data model required for enterprise OpenID Connect SSO.

- `IdentityProvider`: tenant-owned OIDC issuer, client ID, enabled state, and an environment-variable *name* for the client secret.
- `ExternalIdentity`: binds an IdP's immutable `subject` claim to a local user for one tenant.
- `SsoState`: short-lived, single-use state records for authorization-code flow CSRF protection and nonce validation.

All three tenant-owned tables have PostgreSQL RLS policies and require `app.tenant_id` to be set within a transaction.

## Secret handling

`clientSecretEnvVar` stores a reference such as `ACME_OIDC_CLIENT_SECRET`; it does **not** store the secret itself. Real values belong in local `.env` during development and a secret manager in a deployed environment. They must never be committed or returned by tenant administration APIs.

## Identity design

The OIDC `sub` claim is the stable primary identity. Email is retained only as optional metadata because email addresses can change or be reassigned. The unique constraint on `(identityProviderId, subject)` prevents an external identity from being linked to more than one local user.

## Next implementation

The remaining OIDC flow requires tenant-specific issuer, client ID, client secret environment variable, and redirect URL configuration:

```text
start: generate state + PKCE verifier → redirect to issuer
callback: validate state + nonce → exchange code → verify ID token/JWKS
identity: find/create ExternalIdentity → create local session
```

It will be implemented against a real provider (for example Entra ID or Okta) once that provider configuration is available.
