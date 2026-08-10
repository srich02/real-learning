import type { MembershipRole } from "@/generated/prisma/client";

export type ActiveTenant = {
  tenantId: string;
  userId: string;
  role: MembershipRole;
};

export const isTenantRole = (context: ActiveTenant, allowedRoles: MembershipRole[]): boolean => allowedRoles.includes(context.role);

export function requireRole(context: ActiveTenant, allowedRoles: MembershipRole[]): void {
  if (!isTenantRole(context, allowedRoles)) {
    throw new Error(`Forbidden: role ${context.role} requires one of ${allowedRoles.join(", ")}`);
  }
}