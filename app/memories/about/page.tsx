export const metadata = {
  title: "About",
  description: "About L'Aiguille",
};

export default function AboutPage() {
  const t = {
    title: "About L'Aiguille",
    imageAlt: "A football player standing on the pitch at L'Aiguille stadium in Limoux",
    paragraphs: [
      "L'Aiguille is named after the municipal stadium in Limoux, the small French town where I grew up — and where I discovered what it means to be a sports fan.",
      "May 2011: my first live football match, TFC vs Arles-Avignon. The Ascension tournaments that became a spring ritual. My first game with the senior team. My first goal, scored in front of my grandfather at L'Aiguille.",
      "These moments shaped me. But years later, I realized they were slipping away — scattered across old photos, fading tickets, and memories that deserved better.",
      "That's why I built this platform.",
      "L'Aiguille is where sporting memories live forever. Archive every event you've attended: the matches, the atmosphere, the people who were there with you. Track your journey chronologically, filter by teams, stadiums, or dates, and share your stories with fellow fans.",
      "Whether it's a Champions League final or a local derby at your hometown ground, every moment you've witnessed live has a place here.",
      "Your timeline. Your memories. Forever.",
      "More collaborative features are being added as L'Aiguille grows.",
    ],
  };

  return (
    <article className="max-w-3xl space-y-6 text-sm leading-relaxed text-white/85">
      <h1 className="font-ticker text-[1.65rem] font-bold leading-[0.95] tracking-tight text-white md:text-[2rem]">
        {t.title}
      </h1>
      <figure className="overflow-hidden rounded-2xl border border-white/10 bg-black/20 shadow-[0_24px_60px_-28px_rgba(0,0,0,0.55)] md:rounded-[30px]">
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#122018] sm:aspect-[16/10]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/about-aiguille-stadium.webp"
            alt={t.imageAlt}
            className="h-full w-full object-cover"
            loading="eager"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-white/[0.04]" />
        </div>
      </figure>
      <div className="max-w-2xl space-y-5">
        {t.paragraphs.map((paragraph, index) => (
          <p
            key={paragraph}
            className={index >= t.paragraphs.length - 2 ? "text-white/68" : undefined}
          >
            {paragraph}
          </p>
        ))}
      </div>
    </article>
  );
}

