"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";

export function MarkDoneButton({ id }: { id: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  async function markDone() {
    await fetch(`/api/items/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: "done" }),
    });
    startTransition(() => {
      router.push("/");
      router.refresh();
    });
  }

  return (
    <Button
      type="button"
      disabled={pending}
      onClick={markDone}
      className="h-11 w-full rounded-xl bg-ink font-semibold text-foam"
    >
      Mark as watched
    </Button>
  );
}
