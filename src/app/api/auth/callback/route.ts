import { NextResponse } from "next/server";
import { loginWithMagicToken, safeNextPath, SESSION_COOKIE, sessionCookie } from "@/lib/auth";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const next = safeNextPath(url.searchParams.get("next"));
  try {
    const session = await loginWithMagicToken(url.searchParams.get("token") ?? "");
    const response = NextResponse.redirect(new URL(next, url.origin));
    response.cookies.set(SESSION_COOKIE, session.token, sessionCookie());
    return response;
  } catch {
    const login = new URL("/login", url.origin);
    login.searchParams.set("error", "That link expired. Request a new code.");
    login.searchParams.set("next", next);
    return NextResponse.redirect(login);
  }
}
