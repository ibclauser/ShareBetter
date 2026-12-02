import { Button } from "@/components/ui/button";

export function JoinSection() {
  return (
    <section id="join" className="bg-foam px-6 py-24 md:px-8 md:py-32">
      <div className="mx-auto max-w-3xl text-center">
        <p className="font-heading text-sm font-semibold tracking-[0.18em] text-coral uppercase">
          Early access
        </p>
        <h2 className="mt-4 font-heading text-3xl font-bold tracking-tight text-ink sm:text-4xl md:text-5xl">
          Be first to share better.
        </h2>
        <p className="mx-auto mt-5 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
          We&apos;re building ShareBetter for people who treat recommendations as
          affection. Join the waitlist and we&apos;ll invite you as soon as it&apos;s
          ready.
        </p>
        <form
          className="mx-auto mt-10 flex max-w-md flex-col gap-3 sm:flex-row"
          action="#join"
          method="get"
        >
          <label className="sr-only" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            placeholder="you@example.com"
            className="h-11 flex-1 rounded-md border border-border bg-white px-4 text-sm text-ink outline-none ring-coral/40 transition focus:ring-3"
          />
          <Button
            type="submit"
            size="lg"
            className="h-11 rounded-md bg-coral px-5 text-ink hover:bg-coral/90"
          >
            Join waitlist
          </Button>
        </form>
      </div>
    </section>
  );
}
