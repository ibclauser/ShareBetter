const steps = [
  {
    title: "Catch what moves you",
    body: "Save an article, song, recipe, or place the moment it lights you up — before the tab closes forever.",
  },
  {
    title: "Add a human note",
    body: "Write the why in a sentence or two. That context is what turns a link into a gift.",
  },
  {
    title: "Send it with care",
    body: "Share to one person or a small circle. Beautiful delivery, no algorithm, no noise.",
  },
];

export function HowSection() {
  return (
    <section id="how" className="relative overflow-hidden bg-ink px-6 py-24 text-foam md:px-8 md:py-32">
      <div className="pointer-events-none absolute -right-24 top-16 h-72 w-72 rounded-full bg-coral/20 blur-3xl animate-float-soft" />
      <div className="pointer-events-none absolute -left-16 bottom-8 h-56 w-56 rounded-full bg-tide blur-3xl" />

      <div className="relative mx-auto max-w-6xl">
        <p className="font-heading text-sm font-semibold tracking-[0.18em] text-coral uppercase">
          How
        </p>
        <h2 className="mt-4 max-w-2xl font-heading text-3xl font-bold tracking-tight text-foam sm:text-4xl md:text-5xl">
          Three quiet steps from find to gift.
        </h2>
        <ol className="mt-16 grid gap-12 md:grid-cols-3 md:gap-10">
          {steps.map((step, index) => (
            <li key={step.title}>
              <p className="font-heading text-5xl font-bold text-coral/80">
                {index + 1}
              </p>
              <h3 className="mt-6 font-heading text-xl font-semibold tracking-tight text-foam">
                {step.title}
              </h3>
              <p className="mt-3 text-base leading-relaxed text-foam/70">
                {step.body}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
