import { PRIORITY_META, PRIORITY_ORDER } from "@/lib/priorities";
import type { PriorityCounts } from "@/lib/types";
import { cn } from "@/lib/utils";

export function PriorityCircles({
  counts,
  size = "md",
  className,
}: {
  counts: PriorityCounts;
  size?: "sm" | "md";
  className?: string;
}) {
  const dim = size === "sm" ? "h-4 w-4 text-[9px]" : "h-5 w-5 text-[10px]";
  return (
    <div className={cn("flex flex-col items-center gap-0.5", className)}>
      {PRIORITY_ORDER.map((priority) => {
        const count = counts[priority];
        if (!count) {
          return <div key={priority} className={cn(dim, "opacity-0")} />;
        }
        return (
          <span
            key={priority}
            className={cn(
              dim,
              "inline-flex items-center justify-center rounded-full font-bold leading-none text-white shadow-sm",
            )}
            style={{ backgroundColor: PRIORITY_META[priority].color }}
            aria-label={`${count} ${PRIORITY_META[priority].label}`}
          >
            {count}
          </span>
        );
      })}
    </div>
  );
}
