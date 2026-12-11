import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { deliverLoginCode, emailCodesEnabled } from "@/lib/email";
import { sql } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import {
  createProfile,
  ensureStarterCategories,
  findProfileByEmail,
  updateDisplayName,
} from "@/lib/data";
import type { Profile } from "@/lib/types";

const CODE_MINUTES = 15;
const SESSION_DAYS = 30;

export function hashSecret(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function randomToken(): string {
  return randomBytes(32).toString("base64url");
}

export function randomCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function safeNextPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/";
  return value;
}

export function appOrigin(request: Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  return new URL(request.url).origin;
}

export async function requestLogin(input: {
  email: string;
  displayName: string;
  origin: string;
  nextPath: string;
}): Promise<{ devCode?: string; delivery: "email" | "log" }> {
  if (!emailCodesEnabled()) {
    throw new Error("Email codes are not available. Sign in with your password.");
  }
  const email = normalizeEmail(input.email);
  if (!isEmail(email)) throw new Error("Enter a valid email address");

  const code = randomCode();
  const token = randomToken();
  const displayName = input.displayName.trim().slice(0, 40);
  await sql(
    `update login_codes
     set consumed_at = now()
     where email = $1 and consumed_at is null`,
    [email],
  );
  await sql(
    `insert into login_codes (email, code_hash, token_hash, display_name, expires_at)
     values ($1, $2, $3, $4, now() + interval '${CODE_MINUTES} minutes')`,
    [email, hashSecret(code), hashSecret(token), displayName],
  );

  const next = safeNextPath(input.nextPath);
  const link = `${input.origin}/api/auth/callback?token=${encodeURIComponent(token)}&next=${encodeURIComponent(next)}`;
  const delivery = await deliverLoginCode({ email, code, link });
  return {
    delivery: delivery.sent ? "email" : "log",
    devCode: process.env.NODE_ENV !== "production" ? code : undefined,
  };
}

export async function loginWithCode(
  email: string,
  code: string,
): Promise<{ token: string; profile: Profile }> {
  const normalized = normalizeEmail(email);
  const rows = await sql<{
    id: string;
    code_hash: string;
    display_name: string;
  }>(
    `select id, code_hash, display_name
     from login_codes
     where email = $1
       and consumed_at is null
       and expires_at > now()
     order by created_at desc
     limit 1`,
    [normalized],
  );
  const row = rows[0];
  if (!row || !sameHash(row.code_hash, hashSecret(code.trim()))) {
    throw new Error("That code didn't match, or it expired.");
  }
  await sql(`update login_codes set consumed_at = now() where id = $1`, [row.id]);
  return openSession(normalized, row.display_name);
}

export async function loginWithMagicToken(
  token: string,
): Promise<{ token: string; profile: Profile }> {
  const rows = await sql<{
    id: string;
    email: string;
    display_name: string;
  }>(
    `select id, email, display_name
     from login_codes
     where token_hash = $1
       and consumed_at is null
       and expires_at > now()
     limit 1`,
    [hashSecret(token)],
  );
  const row = rows[0];
  if (!row) throw new Error("That link expired. Request a new code.");
  await sql(`update login_codes set consumed_at = now() where id = $1`, [row.id]);
  return openSession(row.email, row.display_name);
}

export async function profileForSessionToken(token: string): Promise<Profile | null> {
  if (!token) return null;
  const rows = await sql<Profile>(
    `select p.*
     from sessions s
     join profiles p on p.id = s.profile_id
     where s.token_hash = $1
       and s.expires_at > now()
     limit 1`,
    [hashSecret(token)],
  );
  return rows[0] ?? null;
}

export async function destroySession(token: string): Promise<void> {
  if (!token) return;
  await sql(`delete from sessions where token_hash = $1`, [hashSecret(token)]);
}

export async function signUpWithPassword(input: {
  email: string;
  password: string;
  displayName: string;
}): Promise<{ token: string; profile: Profile }> {
  const email = normalizeEmail(input.email);
  const name = input.displayName.trim().slice(0, 40);
  if (!isEmail(email)) throw new Error("Enter a valid email address");
  if (!name) throw new Error("Enter your name");
  assertPassword(input.password);

  const existing = await findProfileByEmail(email);
  if (existing && (await passwordHashFor(existing.id))) {
    throw new Error("That email already has an account. Sign in instead.");
  }
  const passwordHash = await hashPassword(input.password);
  const profile = existing
    ? await updateDisplayName(existing.id, name)
    : await createProfile({ email, displayName: name });
  if (!existing) await ensureStarterCategories(profile.id);
  await sql(
    `insert into password_credentials (profile_id, password_hash)
     values ($1, $2)
     on conflict (profile_id) do update set password_hash = excluded.password_hash`,
    [profile.id, passwordHash],
  );
  return startSession(profile);
}

export async function signInWithPassword(
  email: string,
  password: string,
): Promise<{ token: string; profile: Profile }> {
  assertPassword(password);
  const profile = await findProfileByEmail(normalizeEmail(email));
  const stored = profile ? await passwordHashFor(profile.id) : null;
  const matches = stored
    ? await verifyPassword(password, stored)
    : await verifyPassword(password, await dummyPasswordHash());
  if (!profile || !stored || !matches) {
    throw new Error("Email or password is wrong.");
  }
  return startSession(profile);
}

function assertPassword(password: string) {
  if (password.length < 8) throw new Error("Use at least 8 characters");
  if (password.length > 200) throw new Error("That password is too long");
}

let dummyHash: Promise<string> | null = null;
function dummyPasswordHash() {
  dummyHash ??= hashPassword("sharebetter-dummy-password");
  return dummyHash;
}

async function passwordHashFor(profileId: string): Promise<string | null> {
  const rows = await sql<{ password_hash: string }>(
    "select password_hash from password_credentials where profile_id = $1 limit 1",
    [profileId],
  );
  return rows[0]?.password_hash ?? null;
}

async function startSession(profile: Profile) {
  const token = randomToken();
  await sql(
    `insert into sessions (token_hash, profile_id, expires_at)
     values ($1, $2, now() + interval '${SESSION_DAYS} days')`,
    [hashSecret(token), profile.id],
  );
  return { token, profile };
}

async function openSession(email: string, displayName: string) {
  let profile = await findProfileByEmail(email);
  const name = displayName.trim();
  if (!profile) {
    profile = await createProfile({
      email,
      displayName: name || email.split("@")[0] || "Friend",
    });
    await ensureStarterCategories(profile.id);
  } else if (name) {
    profile = await updateDisplayName(profile.id, name);
  }
  return startSession(profile);
}

function sameHash(stored: string, incoming: string) {
  const left = Buffer.from(stored);
  const right = Buffer.from(incoming);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export const SESSION_COOKIE = "sb_session";

export function sessionCookie() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * SESSION_DAYS,
  };
}
