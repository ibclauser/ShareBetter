import { NextResponse } from "next/server";
import { safeNextPath, SESSION_COOKIE, sessionCookie, signInWithPassword } from "@/lib/auth";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    email?: string;
    password?: string;
    next?: string;
  } | null;
  try {
    const session = await signInWithPassword(body?.email ?? "", body?.password ?? "");
    const response = NextResponse.json({ ok: true, next: safeNextPath(body?.next) });
    response.cookies.set(SESSION_COOKIE, session.token, sessionCookie());
    return response;
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not sign in" },
      { status: 401 },
    );
  }
}
