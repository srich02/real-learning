import { NextResponse } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import { z } from "zod";

import { TenantAccessDeniedError, getActiveTenant } from "@/lib/active-tenant";
import { getCurrentUser } from "@/lib/session";
import { isTenantRole } from "@/lib/tenant-context";
import { resolveTenantSlug } from "@/lib/tenant-directory";
import { withTenant } from "@/lib/tenant-db";

const usageEventInput = z.object({
  eventType: z.enum(["API_REQUEST", "FEATURE_USAGE", "STORAGE_BYTES", "SEAT"]),
  feature: z.string().trim().min(1).max(100),
  quantity: z.number().int().positive().max(1_000_000).default(1),
  idempotencyKey: z.string().trim().min(1).max(255),
  metadata: z.record(z.string(), z.unknown()).default({}),
});

type RouteContext = { params: Promise<{ slug: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthenticated." }, { status: 401 });

  const { slug } = await params;
  const tenantId = await resolveTenantSlug(slug);
  if (!tenantId) return NextResponse.json({ error: "Not found." }, { status: 404 });

  let activeTenant;
  try {
    activeTenant = await getActiveTenant(user.id, tenantId);
  } catch (error) {
    if (error instanceof TenantAccessDeniedError) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    throw error;
  }
  if (!isTenantRole(activeTenant, ["OWNER", "ADMIN"])) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const input = usageEventInput.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "Invalid usage event." }, { status: 400 });

  const event = await withTenant(activeTenant.tenantId, (tx) =>
    tx.usageEvent.upsert({
      where: {
        tenantId_idempotencyKey: {
          tenantId: activeTenant.tenantId,
          idempotencyKey: input.data.idempotencyKey,
        },
      },
      update: {},
      create: {
        ...input.data,
        tenantId: activeTenant.tenantId,
        metadata: input.data.metadata as Prisma.InputJsonValue,
      },
    }),
  );

  return NextResponse.json({ event });
}
