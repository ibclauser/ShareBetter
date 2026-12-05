"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { DemoPersona } from "@/lib/data";

export function PersonaSwitcher({
  persona,
  name,
}: {
  persona: DemoPersona | null;
  name: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  if (!persona) return null;

  async function switchTo(next: DemoPersona) {
    await fetch("/api/demo/persona", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ persona: next }),
    });
    startTransition(() => router.refresh());
  }

  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      disabled={pending}
      className="h-8 rounded-full px-3 text-xs"
      onClick={() => switchTo(persona === "dan" ? "melody" : "dan")}
      aria-label={`Viewing as ${name}. Switch to ${persona === "dan" ? "Melody" : "Dan"}`}
    >
      Switch to {persona === "dan" ? "Melody" : "Dan"}
    </Button>
  );
}
