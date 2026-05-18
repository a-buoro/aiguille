import { BackLink } from "@/components/aiguille/back-link";

export const metadata = {
  title: "About",
  description: "About L'Aiguille",
};

export default function AboutPage() {
  const t = {
    back: "Memories",
    title: "About L'Aiguille",
    imageAlt: "A football player standing on the pitch at L'Aiguille stadium in Limoux",
    lead: "L'Aiguille is named after the municipal stadium in Limoux, the small French town where I grew up and where I discovered what it means to be a sports fan.",
    story: [
      "May 2011: my first live football match, TFC vs Arles-Avignon. The Ascension tournaments that became a spring ritual. My first game with the senior team. My first goal, scored in front of my grandfather at L'Aiguille.",
      "These moments shaped me. But years later, I realized they were slipping away, scattered across old photos, fading tickets, and memories that deserved better.",
      "That's why I built this platform.",
    ],
    mission: [
      "L'Aiguille is where sporting memories live forever. Archive every event you've attended: the matches, the atmosphere, the people who were there with you.",
      "Track your journey chronologically, filter by teams, stadiums, or dates, and share your stories with fellow fans.",
      "Whether it's a Champions League final or a local derby at your hometown ground, every moment you've witnessed live has a place here.",
    ],
    closing: [
      "Your timeline. Your memories. Forever.",
      "More collaborative features are being added as L'Aiguille grows.",
    ],
  };

  return (
    <article className="max-w-4xl space-y-8 text-white/85">
      <BackLink href="/memories" label={t.back} />

      <div className="max-w-2xl space-y-4">
        <h1 className="font-ticker text-[1.65rem] font-bold leading-[0.95] tracking-tight text-white md:text-[2rem]">
          {t.title}
        </h1>
        <p className="max-w-xl text-[1.02rem] leading-7 text-white/90 md:text-[1.08rem]">
          {t.lead}
        </p>
      </div>

      <figure className="max-w-2xl overflow-hidden rounded-2xl border border-white/10 bg-black/20 shadow-[0_24px_60px_-28px_rgba(0,0,0,0.55)] md:rounded-[30px]">
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#122018] sm:aspect-[3/2]">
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

      <div className="max-w-2xl space-y-7 text-[0.97rem] leading-7 md:text-[1rem]">
        <section className="space-y-4">
          {t.story.map(paragraph => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </section>

        <section className="space-y-4">
          <div className="space-y-3">
            {t.mission.slice(0, 2).map(paragraph => (
              <p
                key={paragraph}
                className="rounded-2xl border border-white/12 bg-white/[0.06] px-4 py-4 text-[1.02rem] leading-7 text-white shadow-[0_18px_45px_-28px_rgba(0,0,0,0.55)] md:px-5"
              >
                {paragraph}
              </p>
            ))}
          </div>
          <p>{t.mission[2]}</p>
        </section>

        <section className="space-y-3 border-t border-white/10 pt-5">
          <p className="font-ticker text-[1.1rem] font-semibold tracking-tight text-white">
            {t.closing[0]}
          </p>
          <p className="text-white/65">{t.closing[1]}</p>
        </section>
      </div>
    </article>
  );
}

