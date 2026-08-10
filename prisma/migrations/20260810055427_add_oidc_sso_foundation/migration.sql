-- CreateEnum
CREATE TYPE "IdentityProviderType" AS ENUM ('OIDC');

-- CreateTable
CREATE TABLE "identity_providers" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "type" "IdentityProviderType" NOT NULL DEFAULT 'OIDC',
    "issuer" VARCHAR(2048) NOT NULL,
    "client_id" VARCHAR(1024) NOT NULL,
    "client_secret_env_var" VARCHAR(255) NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "identity_providers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "external_identities" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "identity_provider_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "subject" VARCHAR(1024) NOT NULL,
    "email" VARCHAR(320),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_login_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "external_identities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sso_states" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "state_hash" CHAR(64) NOT NULL,
    "nonce" VARCHAR(255) NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sso_states_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "identity_providers_tenant_id_issuer_key" ON "identity_providers"("tenant_id", "issuer");

-- CreateIndex
CREATE INDEX "external_identities_tenant_id_email_idx" ON "external_identities"("tenant_id", "email");

-- CreateIndex
CREATE UNIQUE INDEX "external_identities_identity_provider_id_subject_key" ON "external_identities"("identity_provider_id", "subject");

-- CreateIndex
CREATE UNIQUE INDEX "external_identities_tenant_id_user_id_identity_provider_id_key" ON "external_identities"("tenant_id", "user_id", "identity_provider_id");

-- CreateIndex
CREATE UNIQUE INDEX "sso_states_state_hash_key" ON "sso_states"("state_hash");

-- CreateIndex
CREATE INDEX "sso_states_expires_at_idx" ON "sso_states"("expires_at");

-- AddForeignKey
ALTER TABLE "identity_providers" ADD CONSTRAINT "identity_providers_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "external_identities" ADD CONSTRAINT "external_identities_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "external_identities" ADD CONSTRAINT "external_identities_identity_provider_id_fkey" FOREIGN KEY ("identity_provider_id") REFERENCES "identity_providers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "external_identities" ADD CONSTRAINT "external_identities_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sso_states" ADD CONSTRAINT "sso_states_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Tenant isolation for SSO records.
ALTER TABLE "identity_providers" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "identity_providers" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "identity_providers" USING ("tenant_id" = current_setting('app.tenant_id', true)) WITH CHECK ("tenant_id" = current_setting('app.tenant_id', true));
ALTER TABLE "external_identities" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "external_identities" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "external_identities" USING ("tenant_id" = current_setting('app.tenant_id', true)) WITH CHECK ("tenant_id" = current_setting('app.tenant_id', true));
ALTER TABLE "sso_states" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sso_states" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "sso_states" USING ("tenant_id" = current_setting('app.tenant_id', true)) WITH CHECK ("tenant_id" = current_setting('app.tenant_id', true));
