import Image from "next/image";
import { cn } from "@/lib/utils";

export function SbLogo({
  size = 40,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <Image
      src="/sb-logo.jpg"
      alt="ShareBetter"
      width={size}
      height={size}
      className={cn("rounded-full", className)}
      priority
    />
  );
}
