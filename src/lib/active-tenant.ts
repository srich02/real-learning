import type { ActiveTenant } from "./tenant-context";
import { withTenant } from "./tenant-db";

export class TenantAccessDeniedError extends Error {
  constructor() {
    super("You do not have access to this tenant.");
    this.name = "TenantAccessDeniedError";
  }
}

export async function getActiveTenant(
  userId: string,
  tenantId: string,
): Promise<ActiveTenant> {
  if (!userId || !tenantId) {
    throw new TenantAccessDeniedError();
  }

  return withTenant(tenantId, async (tx) => {
    const membership = await tx.membership.findUnique({
      where: {
        tenantId_userId: {
          tenantId,
          userId,
        },
      },
    });

    if (!membership) {
      throw new TenantAccessDeniedError();
    }

    return {
      tenantId: membership.tenantId,
      userId: membership.userId,
      role: membership.role,
    };
  });
}