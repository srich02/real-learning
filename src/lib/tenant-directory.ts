import { prisma } from "@/lib/db";

/** Resolves a stable public tenant slug through a narrowly scoped SQL function. */
export async function resolveTenantSlug(slug: string): Promise<string | null> {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;

  const rows = await prisma.$queryRaw<{ id: string }[]>`
    SELECT id FROM public.resolve_tenant_slug(${slug})
  `;
  return rows[0]?.id ?? null;
}
