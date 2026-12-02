import Link from "next/link";
import { Button } from "@/components/ui/button";

const links = [
  { href: "#why", label: "Why" },
  { href: "#how", label: "How" },
  { href: "#join", label: "Join" },
];

export function SiteHeader() {
  return (
    <header className="absolute inset-x-0 top-0 z-20">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5 md:px-8">
        <Link
          href="/"
          className="font-heading text-lg font-bold tracking-tight text-foam"
        >
          ShareBetter
        </Link>
        <nav className="hidden items-center gap-8 md:flex">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm text-foam/80 transition-colors hover:text-foam"
            >
              {link.label}
            </a>
          ))}
        </nav>
        <Button
          render={<a href="#join" />}
          nativeButton={false}
          variant="outline"
          size="sm"
          className="border-foam/30 bg-transparent text-foam hover:bg-foam/10 hover:text-foam"
        >
          Get early access
        </Button>
      </div>
    </header>
  );
}
