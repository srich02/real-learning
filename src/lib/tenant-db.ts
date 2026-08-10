import type { Prisma } from "@/generated/prisma/client";

import { prisma } from "@/lib/db";

export type TenantTransaction = Prisma.TransactionClient;

/**
 * Runs work with a transaction-local tenant identifier used by PostgreSQL RLS.
 * Do not issue tenant-scoped queries through `prisma` directly; use this helper
 * after authentication and tenant authorization have completed.
 */
export async function withTenant<T>(
  tenantId: string,
  operation: (tx: TenantTransaction) => Promise<T>,
): Promise<T> {
  if (!tenantId) {
    throw new Error("A tenant ID is required for tenant-scoped database access");
  }

  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('app.tenant_id', ${tenantId}, true)`;
    return operation(tx);
  });
}
