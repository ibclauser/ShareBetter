import Link from "next/link";
import { AppIcon } from "@/components/app-icon";
import { SbLogo } from "@/components/sb-logo";
import { listInbox } from "@/lib/data";
import { PRIORITY_META } from "@/lib/priorities";
import { getSourceApp } from "@/lib/source-apps";
import { resolveViewer } from "@/lib/session";

export default async function InboxAppPage({
  params,
  searchParams,
}: {
  params: Promise<{ app: string }>;
  searchParams: Promise<{ mode?: string }>;
}) {
  const { app } = await params;
  const { mode: modeParam } = await searchParams;
  const mode = modeParam === "save" ? "save" : "share";
  const { profile } = await resolveViewer();
  const items = (await listInbox(profile.id, { mode, status: "pending" })).filter(
    (item) => item.source_app === app,
  );
  const meta = getSourceApp(app);

  return (
    <div className="mx-auto flex min-h-[100svh] w-full max-w-md flex-col bg-foam px-4 pb-10 pt-5">
      <header className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <SbLogo size={32} />
          <div className="flex items-center gap-2">
            <AppIcon sourceApp={app} size={28} />
            <h1 className="font-heading text-lg font-bold text-ink">
              {meta.label}
            </h1>
          </div>
        </div>
        <Link href={mode === "save" ? "/?mode=save" : "/"} className="text-sm text-muted-foreground">
          Back
        </Link>
      </header>

      <ul className="animate-rise space-y-2">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              href={`/items/${item.id}`}
              className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-sm"
            >
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: PRIORITY_META[item.priority].color }}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink">
                  {item.title || item.url}
                </p>
                <p className="text-xs text-muted-foreground">
                  {PRIORITY_META[item.priority].label}
                  {item.category_name ? ` · ${item.category_name}` : ""}
                </p>
              </div>
            </Link>
          </li>
        ))}
        {items.length === 0 && (
          <p className="rounded-2xl bg-white px-4 py-8 text-center text-sm text-muted-foreground">
            Nothing pending from {meta.label}.
          </p>
        )}
      </ul>
    </div>
  );
}
