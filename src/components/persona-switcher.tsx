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
    <div className="flex items-center gap-2">
      <span className="text-xs text-muted-foreground">Viewing as {name}</span>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={pending}
        className="h-7 rounded-md px-2 text-xs"
        onClick={() => switchTo(persona === "dan" ? "melody" : "dan")}
      >
        Switch to {persona === "dan" ? "Melody" : "Dan"}
      </Button>
    </div>
  );
}
