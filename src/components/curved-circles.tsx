import { AppIcon } from "@/components/app-icon";
import { PRIORITY_META, PRIORITY_ORDER } from "@/lib/priorities";
import type { Priority, PriorityCounts } from "@/lib/types";

const EMPTY: PriorityCounts = { immediate: 0, high: 0, medium: 0, low: 0 };

/**
 * Four priority circles curve along the icon's right edge.
 * Red and blue sit farther left; orange and green sit out on the bulge.
 * A zero count stays in its slot but is hidden.
 * Badge mode draws all four, with a white 1 in the chosen circle.
 */
export function AppWithCircles({
  sourceApp,
  counts = EMPTY,
  badge,
  size = 58,
}: {
  sourceApp: string;
  counts?: PriorityCounts;
  badge?: Priority | null;
  size?: number;
}) {
  const circle = Math.max(13, Math.round(size * 0.26));
  const width = size + Math.round(circle * 0.95);
  const height = size + Math.round(circle * 0.9);
  const iconTop = Math.round(circle * 0.45);
  const inset = Math.round(circle * 0.55);
  const slots: Record<Priority, { top: number; right: number }> = {
    immediate: { top: 0, right: inset },
    high: { top: Math.round(height * 0.2), right: 0 },
    medium: { top: Math.round(height * 0.48), right: 0 },
    low: { top: height - circle, right: inset },
  };

  return (
    <div className="relative shrink-0" style={{ width, height }}>
      <div className="absolute left-0" style={{ top: iconTop }}>
        <AppIcon sourceApp={sourceApp} size={size} />
      </div>
      {PRIORITY_ORDER.map((priority) => {
        const count = counts[priority] ?? 0;
        const showNumber = badge ? priority === badge : count > 0;
        const visible = badge ? true : count > 0;
        const label = showNumber ? (badge ? "1" : String(count)) : "";
        return (
          <span
            key={priority}
            className="absolute inline-flex items-center justify-center rounded-full font-bold leading-none text-white shadow-sm"
            style={{
              width: circle,
              height: circle,
              top: slots[priority].top,
              right: slots[priority].right,
              backgroundColor: PRIORITY_META[priority].color,
              fontSize: circle * 0.52,
              visibility: visible ? "visible" : "hidden",
            }}
            aria-hidden={!visible}
            aria-label={
              visible
                ? badge
                  ? priority === badge
                    ? `1 ${PRIORITY_META[priority].rowLabel}`
                    : PRIORITY_META[priority].rowLabel
                  : `${count} ${PRIORITY_META[priority].rowLabel}`
                : undefined
            }
          >
            {label}
          </span>
        );
      })}
    </div>
  );
}
