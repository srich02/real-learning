import "dotenv/config";

import { prisma } from "../src/lib/db";
import { hashPassword } from "../src/lib/password";

async function main() {
  const passwordHash = await hashPassword("Learn123!");

  await prisma.$transaction(async (tx) => {
    const acme = await tx.tenant.upsert({
      where: { slug: "acme" },
      update: { name: "Acme Corporation" },
      create: { slug: "acme", name: "Acme Corporation" },
      select: { id: true },
    });
    const globex = await tx.tenant.upsert({
      where: { slug: "globex" },
      update: { name: "Globex Corporation" },
      create: { slug: "globex", name: "Globex Corporation" },
      select: { id: true },
    });

    const anna = await tx.user.upsert({
      where: { email: "anna@example.test" },
      update: { name: "Anna Admin", passwordHash },
      create: { email: "anna@example.test", name: "Anna Admin", passwordHash },
      select: { id: true },
    });
    const vincent = await tx.user.upsert({
      where: { email: "vincent@example.test" },
      update: { name: "Vincent Viewer", passwordHash },
      create: { email: "vincent@example.test", name: "Vincent Viewer", passwordHash },
      select: { id: true },
    });

    await tx.membership.upsert({
      where: { tenantId_userId: { tenantId: acme.id, userId: anna.id } },
      update: { role: "ADMIN" },
      create: { tenantId: acme.id, userId: anna.id, role: "ADMIN" },
    });
    await tx.membership.upsert({
      where: { tenantId_userId: { tenantId: acme.id, userId: vincent.id } },
      update: { role: "VIEWER" },
      create: { tenantId: acme.id, userId: vincent.id, role: "VIEWER" },
    });
    await tx.membership.upsert({
      where: { tenantId_userId: { tenantId: globex.id, userId: anna.id } },
      update: { role: "OWNER" },
      create: { tenantId: globex.id, userId: anna.id, role: "OWNER" },
    });

    await tx.usageEvent.upsert({
      where: {
        tenantId_idempotencyKey: {
          tenantId: acme.id,
          idempotencyKey: "seed-acme-api-request",
        },
      },
      update: {},
      create: {
        tenantId: acme.id,
        eventType: "API_REQUEST",
        feature: "tenant-dashboard",
        idempotencyKey: "seed-acme-api-request",
        metadata: { source: "seed" },
      },
    });
  });

  console.log("Seeded Acme, Globex, and demo memberships.");
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
