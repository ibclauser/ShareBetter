import Link from "next/link";
import { AppWithCircles } from "@/components/curved-circles";
import { SbLogo } from "@/components/sb-logo";
import type { Priority } from "@/lib/types";

export function RichNotice({
  senderName,
  sourceApp,
  priority,
  href,
  saved = false,
}: {
  senderName: string;
  sourceApp: string;
  priority: Priority;
  href?: string;
  saved?: boolean;
}) {
  const className = "flex min-w-0 items-center gap-3 rounded-2xl bg-white px-3 py-3 shadow-sm";
  const body = (
    <>
      <SbLogo size={52} />
      <p className="min-w-0 flex-1 font-heading text-[15px] font-semibold leading-snug text-ink">
        {saved ? "You saved a" : `${senderName} just sent you a`}
      </p>
      <AppWithCircles sourceApp={sourceApp} badge={priority} size={48} />
    </>
  );
  if (!href) return <div className={className}>{body}</div>;
  return (
    <Link href={href} className={className}>
      {body}
    </Link>
  );
}
