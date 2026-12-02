import type { Priority, PriorityCounts } from "@/lib/types";

export const PRIORITY_ORDER: Priority[] = ["now", "high", "medium", "low"];

export const PRIORITY_META: Record<
  Priority,
  { label: string; short: string; color: string; text: string }
> = {
  now: {
    label: "Please watch now",
    short: "Now",
    color: "#e11d48",
    text: "#ffffff",
  },
  high: {
    label: "High",
    short: "High",
    color: "#f97316",
    text: "#ffffff",
  },
  medium: {
    label: "Medium",
    short: "Med",
    color: "#22c55e",
    text: "#ffffff",
  },
  low: {
    label: "Low",
    short: "Low",
    color: "#3b82f6",
    text: "#ffffff",
  },
};

export function emptyCounts(): PriorityCounts {
  return { now: 0, high: 0, medium: 0, low: 0 };
}
