import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { safeNextPath } from "@/lib/auth";
import { emailCodesEnabled } from "@/lib/email";
import { demoEnabled, resolveViewer } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const nextPath = safeNextPath(params.next);
  const viewer = await resolveViewer();
  if (viewer.profile && !viewer.simulated) redirect(nextPath);

  return (
    <LoginForm
      nextPath={nextPath}
      initialError={params.error || ""}
      demo={demoEnabled()}
      emailCodes={emailCodesEnabled()}
    />
  );
}
