import type { Priority, PriorityCounts } from "@/lib/types";

export const PRIORITY_ORDER: Priority[] = [
  "immediate",
  "high",
  "medium",
  "low",
];

export const PRIORITY_META: Record<
  Priority,
  { sendLabel: string; rowLabel: string; short: string; color: string; text: string }
> = {
  immediate: {
    sendLabel: "Please watch immediately",
    rowLabel: "Watch Immediately",
    short: "Immediate",
    color: "#e11d2e",
    text: "#ffffff",
  },
  high: {
    sendLabel: "High",
    rowLabel: "High",
    short: "High",
    color: "#f97316",
    text: "#ffffff",
  },
  medium: {
    sendLabel: "Medium",
    rowLabel: "Medium",
    short: "Medium",
    color: "#22c55e",
    text: "#ffffff",
  },
  low: {
    sendLabel: "Low",
    rowLabel: "Low",
    short: "Low",
    color: "#3b82f6",
    text: "#ffffff",
  },
};

export function isPriority(value: string | null | undefined): value is Priority {
  return (
    value === "immediate" ||
    value === "high" ||
    value === "medium" ||
    value === "low"
  );
}

export function emptyCounts(): PriorityCounts {
  return { immediate: 0, high: 0, medium: 0, low: 0 };
}
