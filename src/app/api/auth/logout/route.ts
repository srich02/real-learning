import { NextResponse } from "next/server";

import { deleteSession, sessionCookieName } from "@/lib/session";

export async function POST(request: Request) {
  await deleteSession(request.headers.get("cookie")?.match(new RegExp(`${sessionCookieName}=([^;]+)`))?.[1]);

  const response = new NextResponse(null, { status: 204 });
  response.cookies.set(sessionCookieName, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
