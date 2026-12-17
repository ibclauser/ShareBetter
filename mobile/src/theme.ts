export const colors = {
  yellow: "#ffe14a",
  red: "#e11d2e",
  ink: "#121417",
  foam: "#f5f6f8",
  muted: "#5c6570",
  white: "#ffffff",
  line: "#d5d9e0",
  immediate: "#e11d2e",
  high: "#f97316",
  medium: "#22c55e",
  low: "#3b82f6",
};

export const priorities = [
  { id: "immediate", label: "Immediate", color: colors.immediate },
  { id: "high", label: "High", color: colors.high },
  { id: "medium", label: "Medium", color: colors.medium },
  { id: "low", label: "Low", color: colors.low },
] as const;

export type Priority = (typeof priorities)[number]["id"];

export function priorityMeta(id: string) {
  return priorities.find((item) => item.id === id) ?? priorities[3];
}
