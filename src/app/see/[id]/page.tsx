import Link from "next/link";
import { notFound } from "next/navigation";
import { AppIcon } from "@/components/app-icon";
import { SbLogo } from "@/components/sb-logo";
import { sql } from "@/lib/db";
import { ensureDemoWorld } from "@/lib/data";
import { PRIORITY_META } from "@/lib/priorities";
import { getSourceApp } from "@/lib/source-apps";
import type { SharedItem } from "@/lib/types";

export default async function SeePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await ensureDemoWorld();
  const rows = await sql<SharedItem>(
    `select i.*, c.name as category_name, p.display_name as sender_name
     from shared_items i
     left join categories c on c.id = i.category_id
     left join profiles p on p.id = i.sender_id
     where i.id = $1
     limit 1`,
    [id],
  );
  const item = rows[0];
  if (!item) notFound();

  return (
    <div className="mx-auto flex min-h-[100svh] w-full max-w-md flex-col bg-ink px-4 pb-10 pt-8 text-foam">
      <div className="mb-8 flex items-center gap-3">
        <SbLogo size={40} />
        <div>
          <p className="font-heading text-lg font-bold">ShareBetter</p>
          <p className="text-xs text-foam/70">share it like you love them</p>
        </div>
      </div>

      <div className="animate-rise rounded-2xl bg-white/5 p-5 ring-1 ring-white/10">
        <p className="text-sm text-foam/70">
          {item.sender_name || "Someone"} just sent you
        </p>
        <div className="mt-3 flex items-center gap-3">
          <AppIcon sourceApp={item.source_app} size={48} />
          <div>
            <p className="font-heading text-xl font-bold">
              {getSourceApp(item.source_app).label}
            </p>
            <p className="text-sm text-foam/70">{item.title}</p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <span
            className="rounded-full px-2.5 py-1 text-xs font-bold text-white"
            style={{ backgroundColor: PRIORITY_META[item.priority].color }}
          >
            {PRIORITY_META[item.priority].sendLabel}
          </span>
          {item.category_name && (
            <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs">
              {item.category_name}
            </span>
          )}
        </div>
        <p className="animate-rise-delay-1 mt-5 text-sm leading-relaxed text-foam/80">
          That colored dot is priority. Red means please watch immediately.
          Orange is high, green medium, blue low. Categories keep the queue sane.
        </p>
        <a
          href={item.url}
          target="_blank"
          rel="noreferrer"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-sb-yellow px-4 font-semibold text-ink"
        >
          Open item
        </a>
      </div>

      <p className="mt-8 text-center text-sm text-foam/60">
        Want your own triage queue?{" "}
        <Link href="/" className="text-sb-yellow underline-offset-2 hover:underline">
          Try ShareBetter
        </Link>
      </p>
    </div>
  );
}
