"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { PersonaSwitcher } from "@/components/persona-switcher";
import type { DemoPersona } from "@/lib/data";

export function AccountBar({
  persona,
  name,
  simulated,
}: {
  persona: DemoPersona | null;
  name: string;
  simulated: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  if (simulated && persona) {
    return (
      <div className="flex flex-col items-end gap-1">
        <PersonaSwitcher persona={persona} name={name} />
        <Link href="/login" className="text-xs font-medium text-ink underline-offset-2 hover:underline">
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={pending}
      className="text-xs font-medium text-muted-foreground"
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        startTransition(() => {
          router.push("/login");
          router.refresh();
        });
      }}
    >
      Sign out
    </button>
  );
}
