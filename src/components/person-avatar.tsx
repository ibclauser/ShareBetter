import { cn } from "@/lib/utils";

export function PersonAvatar({
  name,
  self = false,
  size = 48,
}: {
  name: string;
  self?: boolean;
  size?: number;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-heading font-bold",
        self ? "bg-sb-yellow text-ink" : "bg-ink text-foam",
      )}
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      aria-hidden
    >
      {name.trim().slice(0, 1).toUpperCase() || "?"}
    </span>
  );
}
