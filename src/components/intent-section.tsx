const pains = [
  {
    title: "Forwarded and forgotten",
    body: "A raw link in a group chat carries none of why it mattered to you — so it rarely lands.",
  },
  {
    title: "Care without clutter",
    body: "The people you love deserve more than a dump of tabs. They deserve a note that says you thought of them.",
  },
  {
    title: "Sharing is affection",
    body: "A recommendation is a small gift. ShareBetter makes that gift feel intentional again.",
  },
];

export function IntentSection() {
  return (
    <section id="why" className="bg-mist px-6 py-24 md:px-8 md:py-32">
      <div className="mx-auto max-w-6xl">
        <p className="font-heading text-sm font-semibold tracking-[0.18em] text-coral uppercase">
          Why
        </p>
        <h2 className="mt-4 max-w-2xl font-heading text-3xl font-bold tracking-tight text-ink sm:text-4xl md:text-5xl">
          Careless sharing is easy. Thoughtful sharing is rare.
        </h2>
        <div className="mt-16 grid gap-12 md:grid-cols-3 md:gap-10">
          {pains.map((item, index) => (
            <div key={item.title}>
              <p className="font-heading text-sm font-semibold text-coral">
                0{index + 1}
              </p>
              <h3 className="mt-4 font-heading text-xl font-semibold tracking-tight text-ink">
                {item.title}
              </h3>
              <p className="mt-3 text-base leading-relaxed text-muted-foreground">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
