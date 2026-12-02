import { cookies, headers } from "next/headers";
import { getIdentity } from "../../cursor/identity";
import {
  DEMO_PROFILES,
  ensureProfile,
  type DemoPersona,
} from "@/lib/data";
import type { Profile } from "@/lib/types";

const PERSONA_COOKIE = "sb_persona";

export async function resolveViewer(request?: Request): Promise<{
  profile: Profile;
  persona: DemoPersona | null;
  simulated: boolean;
}> {
  const identity = request
    ? await getIdentity(request)
    : await getIdentity(await headers());

  const cookieStore = await cookies();
  const raw = cookieStore.get(PERSONA_COOKIE)?.value || "melody";
  const persona = (raw in DEMO_PROFILES ? raw : "melody") as DemoPersona;

  // Local / preview: demo persona cookie drives Dan vs Melody so the pair
  // flow can be exercised without real multi-account auth.
  if (!identity.verified || ("simulated" in identity && identity.simulated)) {
    const demo = DEMO_PROFILES[persona];
    const profile = await ensureProfile({
      sub: demo.id,
      email: demo.email,
      name: demo.display_name,
    });
    return { profile, persona, simulated: true };
  }

  const profile = await ensureProfile({
    sub: identity.sub,
    email: identity.email,
    name: identity.name,
  });
  return { profile, persona: null, simulated: false };
}

export { PERSONA_COOKIE };
