import Link from "next/link";
import { notFound } from "next/navigation";
import { AppIcon } from "@/components/app-icon";
import { MarkDoneButton } from "@/components/mark-done-button";
import { SbLogo } from "@/components/sb-logo";
import { getItem } from "@/lib/data";
import { PRIORITY_META } from "@/lib/priorities";
import { getSourceApp } from "@/lib/source-apps";
import { resolveViewer } from "@/lib/session";

export default async function ItemPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { profile } = await resolveViewer();
  const item = await getItem(id, profile.id);
  if (!item) notFound();

  return (
    <div className="mx-auto flex min-h-[100svh] w-full max-w-md flex-col bg-foam px-4 pb-10 pt-5">
      <header className="mb-6 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <SbLogo size={32} />
          <span className="font-heading text-sm font-bold text-ink">
            ShareBetter
          </span>
        </Link>
        <Link href="/" className="text-sm text-muted-foreground">
          Back
        </Link>
      </header>

      <div className="animate-rise rounded-2xl bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3">
          <AppIcon sourceApp={item.source_app} size={48} />
          <div>
            <p className="text-xs text-muted-foreground">
              {getSourceApp(item.source_app).label}
              {item.sender_name ? ` · from ${item.sender_name}` : ""}
            </p>
            <h1 className="font-heading text-xl font-bold text-ink">
              {item.title || "Shared item"}
            </h1>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <span
            className="rounded-full px-2.5 py-1 text-xs font-bold text-white"
            style={{ backgroundColor: PRIORITY_META[item.priority].color }}
          >
            {PRIORITY_META[item.priority].label}
          </span>
          {item.category_name && (
            <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-ink">
              {item.category_name}
            </span>
          )}
          {item.status === "done" && (
            <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
              Done
            </span>
          )}
        </div>

        <a
          href={item.url}
          target="_blank"
          rel="noreferrer"
          className="mt-5 block break-all rounded-xl bg-foam px-3 py-3 text-sm text-ink underline-offset-2 hover:underline"
        >
          {item.url}
        </a>

        {item.status === "pending" && (
          <div className="mt-5">
            <MarkDoneButton id={item.id} />
          </div>
        )}
      </div>
    </div>
  );
}
