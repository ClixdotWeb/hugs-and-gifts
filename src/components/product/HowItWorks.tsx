const steps = [
  { title: "Choose your options", text: "Pick a size, shape and quantity. The price updates as you go." },
  { title: "Upload & personalise", text: "Add photos from your phone, then crop, zoom and add a message." },
  { title: "We print & deliver", text: "Printed, hand-checked and packed with care, then shipped to your door." },
];

/** Three numbered steps divided by hairlines — same style as "Our promise" on the homepage. */
export function HowItWorks() {
  return (
    <section aria-labelledby="how-heading" className="py-8 sm:py-20 lg:py-28">
      <div className="text-center">
        <p className="eyebrow">Simple from start to finish</p>
        <h2 id="how-heading" className="section-title mt-2">
          How it works
        </h2>
      </div>
      <ol className="mx-auto mt-4 grid max-w-5xl divide-y divide-line sm:mt-10 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {steps.map(({ title, text }, i) => (
          <li key={title} className="flex gap-3 py-3 first:pt-0 sm:block sm:px-8 sm:py-2 sm:text-center sm:first:pt-2">
            <span className="w-6 shrink-0 pt-0.5 font-sans text-xs font-bold tracking-[0.2em] text-brand-500 sm:w-auto">{String(i + 1).padStart(2, "0")}</span>
            <div>
              <h3 className="text-base leading-tight sm:mt-2 sm:text-[24px]">{title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted sm:mx-auto sm:mt-2 sm:max-w-[17rem]">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
