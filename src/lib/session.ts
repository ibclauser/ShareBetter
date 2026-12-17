import { cookies, headers } from "next/headers";
import { profileForSessionToken, SESSION_COOKIE } from "@/lib/auth";
import { DEMO_PROFILES, ensureProfile, type DemoPersona } from "@/lib/data";
import type { Profile } from "@/lib/types";

export const PERSONA_COOKIE = "sb_persona";

export function demoEnabled() {
  if (process.env.NODE_ENV !== "production") return true;
  const flag = process.env.SB_DEMO?.trim().toLowerCase();
  return flag === "1" || flag === "true" || flag === "yes";
}

export function bearerToken(header: string | null | undefined): string {
  if (!header) return "";
  const match = /^Bearer\s+(\S+)$/i.exec(header.trim());
  return match?.[1] ?? "";
}

export async function resolveViewer(): Promise<{
  profile: Profile | null;
  persona: DemoPersona | null;
  simulated: boolean;
  demoEnabled: boolean;
}> {
  const demo = demoEnabled();
  const bearer = bearerToken((await headers()).get("authorization"));
  if (bearer) {
    const profile = await profileForSessionToken(bearer);
    return {
      profile,
      persona: null,
      simulated: false,
      demoEnabled: demo,
    };
  }

  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE)?.value ?? "";
  if (sessionToken) {
    const profile = await profileForSessionToken(sessionToken);
    if (profile) {
      return { profile, persona: null, simulated: false, demoEnabled: demo };
    }
  }

  if (!demo) {
    return { profile: null, persona: null, simulated: false, demoEnabled: false };
  }

  const raw = cookieStore.get(PERSONA_COOKIE)?.value || "melody";
  const persona = (raw in DEMO_PROFILES ? raw : "melody") as DemoPersona;
  const demoProfile = DEMO_PROFILES[persona];
  const profile = await ensureProfile({
    sub: demoProfile.id,
    email: demoProfile.email,
    name: demoProfile.display_name,
  });
  return { profile, persona, simulated: true, demoEnabled: true };
}
