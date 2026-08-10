import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { createSession, sessionCookie } from "@/lib/session";

const loginInput = z.object({
  email: z.string().email().max(320).transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(1024),
});

export async function POST(request: Request) {
  const input = loginInput.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });

  const user = await prisma.user.findUnique({ where: { email: input.data.email } });
  const valid = user?.passwordHash && (await verifyPassword(input.data.password, user.passwordHash));
  if (!valid || !user) return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });

  const { token, expiresAt } = await createSession(user.id, {
    ipAddress: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim(),
    userAgent: request.headers.get("user-agent")?.slice(0, 1024),
  });
  const response = NextResponse.json({ user: { id: user.id, email: user.email, name: user.name } });
  const cookie = sessionCookie(token, expiresAt);
  response.cookies.set(cookie.name, cookie.value, cookie.options);
  return response;
}
