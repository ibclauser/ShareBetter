import { getSourceApp } from "@/lib/source-apps";
import { cn } from "@/lib/utils";

export function AppIcon({
  sourceApp,
  size = 56,
  className,
}: {
  sourceApp: string;
  size?: number;
  className?: string;
}) {
  const meta = getSourceApp(sourceApp);
  return (
    <div
      className={cn(
        "flex items-center justify-center rounded-[22%] font-bold text-white shadow-sm",
        className,
      )}
      style={{
        width: size,
        height: size,
        background:
          sourceApp === "instagram"
            ? "linear-gradient(135deg, #f58529, #dd2a7b, #8134af)"
            : meta.color,
        fontSize: size * 0.32,
      }}
      aria-label={meta.label}
    >
      {meta.letter}
    </div>
  );
}
