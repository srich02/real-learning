import { notFound } from "next/navigation";

import { TenantAccessDeniedError, getActiveTenant } from "@/lib/active-tenant";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ email?: string; tenant?: string }>;
};

/**
 * Development-only tenant resolution viewer. Real authentication will replace
 * the email query parameter with a verified session identity.
 */
export default async function TenantContextPage({ searchParams }: PageProps) {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const { email, tenant: tenantSlug } = await searchParams;

  if (!email || !tenantSlug) {
    return (
      <main className="mx-auto max-w-3xl p-10 font-sans">
        <h1 className="text-2xl font-bold">Tenant context viewer</h1>
        <p className="mt-4 text-slate-700">
          Seed the database, then open this page with an email and tenant slug.
        </p>
        <code className="mt-4 block rounded bg-slate-100 p-4 text-sm">
          /dev/tenant-context?email=anna@example.test&amp;tenant=acme
        </code>
      </main>
    );
  }

  const [user, tenant] = await Promise.all([
    prisma.user.findUnique({ where: { email }, select: { id: true } }),
    prisma.tenant.findUnique({ where: { slug: tenantSlug }, select: { id: true } }),
  ]);

  if (!user || !tenant) {
    return <AccessDenied />;
  }

  const activeTenant = await getActiveTenant(user.id, tenant.id).catch((error: unknown) => {
    if (error instanceof TenantAccessDeniedError) {
      return null;
    }
    throw error;
  });

  if (!activeTenant) {
    return <AccessDenied />;
  }

  return (
    <main className="mx-auto max-w-3xl p-10 font-sans">
      <p className="text-sm font-semibold tracking-wide text-cyan-700 uppercase">
        Development-only viewer
      </p>
      <h1 className="mt-2 text-2xl font-bold">Resolved active tenant</h1>
      <pre className="mt-6 overflow-x-auto rounded bg-slate-950 p-5 text-sm text-cyan-100">
        {JSON.stringify(activeTenant, null, 2)}
      </pre>
    </main>
  );
}

function AccessDenied() {
  return (
    <main className="mx-auto max-w-3xl p-10 font-sans">
      <h1 className="text-2xl font-bold">Tenant access denied</h1>
      <p className="mt-4 text-slate-700">
        This user does not have a membership in the requested tenant.
      </p>
    </main>
  );
}
