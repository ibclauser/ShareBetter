import Image from "next/image";
import { Button } from "@/components/ui/button";

export function Hero() {
  return (
    <section className="relative min-h-[100svh] overflow-hidden bg-ink text-foam">
      <Image
        src="/hero.jpg"
        alt="Friends sharing a quiet moment together"
        fill
        priority
        className="animate-soft-zoom object-cover"
        sizes="100vw"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/70 to-ink/25" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(255,122,102,0.18)_0%,_transparent_45%)]" />

      <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-6xl flex-col justify-end px-6 pb-16 pt-28 md:px-8 md:pb-20">
        <p className="animate-rise font-heading text-5xl leading-none font-bold tracking-tight text-foam sm:text-7xl md:text-8xl">
          ShareBetter
        </p>
        <div className="mt-8 h-px w-24 origin-left bg-coral animate-draw-line" />
        <h1 className="animate-rise-delay-1 mt-8 max-w-xl font-heading text-2xl leading-snug font-semibold tracking-tight text-foam sm:text-3xl md:text-4xl">
          Share it like you love them.
        </h1>
        <p className="animate-rise-delay-2 mt-4 max-w-md text-base leading-relaxed text-foam/80 sm:text-lg">
          Pass along the good stuff with context and care — so the people who
          matter feel considered, not dumped on.
        </p>
        <div className="animate-rise-delay-3 mt-8 flex flex-wrap items-center gap-3">
          <Button
            render={<a href="#join" />}
            nativeButton={false}
            size="lg"
            className="h-11 rounded-md bg-coral px-5 text-ink hover:bg-coral/90"
          >
            Join the waitlist
          </Button>
          <Button
            render={<a href="#how" />}
            nativeButton={false}
            variant="outline"
            size="lg"
            className="h-11 rounded-md border-foam/35 bg-transparent px-5 text-foam hover:bg-foam/10 hover:text-foam"
          >
            See how it works
          </Button>
        </div>
      </div>
    </section>
  );
}
