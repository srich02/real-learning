import { z } from "zod";

import { prisma } from "@/lib/db";

const tenantSlug = z
  .string()
  .min(3)
  .max(63)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, digits, and hyphens.");

export const provisionTenantInput = z.object({
  slug: tenantSlug,
  name: z.string().trim().min(1).max(255),
  ownerEmail: z.string().trim().email().max(320).transform((email) => email.toLowerCase()),
  ownerName: z.string().trim().min(1).max(255).optional(),
});

export type ProvisionTenantInput = z.input<typeof provisionTenantInput>;

/**
 * Creates a tenant and its first OWNER membership.
 *
 * This must run with a separate provisioning database role in production. The
 * normal runtime role is deliberately restricted by tenant RLS and cannot use
 * this cross-tenant operation.
 */
export async function provisionTenant(input: ProvisionTenantInput) {
  const data = provisionTenantInput.parse(input);

  return prisma.$transaction(async (tx) => {
    const existingTenant = await tx.tenant.findUnique({
      where: { slug: data.slug },
      select: { id: true },
    });

    if (existingTenant) {
      throw new Error("A tenant with this slug already exists.");
    }

    const owner = await tx.user.upsert({
      where: { email: data.ownerEmail },
      update: { name: data.ownerName },
      create: { email: data.ownerEmail, name: data.ownerName },
      select: { id: true, email: true },
    });

    const tenant = await tx.tenant.create({
      data: { slug: data.slug, name: data.name },
      select: { id: true, slug: true, name: true },
    });

    await tx.membership.create({
      data: {
        tenantId: tenant.id,
        userId: owner.id,
        role: "OWNER",
      },
    });

    return { tenant, owner };
  });
}
