import Link from "next/link";

import { getMemoriesLang } from "@/lib/memories/lang";

export const metadata = {
  title: "Community Standards",
  description: "Community standards for L'Aiguille memories",
};

const STANDARDS_EN = [
  {
    title: "Respect people in every memory",
    body: "Do not harass, threaten, shame, or target supporters, clubs, or communities.",
  },
  {
    title: "No hateful, violent, or exploitative content",
    body: "Memories must not glorify violence, hate speech, exploitation, or dangerous behavior.",
  },
  {
    title: "Keep uploads lawful and authentic",
    body: "Do not post illegal material, scams, fraud, spam, or deliberately false information.",
  },
  {
    title: "Protect privacy",
    body: "Avoid sharing private information, personal contact details, or content that invades someone else's privacy.",
  },
  {
    title: "No sexual or restricted content",
    body: "Nudity, sexual activity, and promotion of restricted goods are not allowed in memories.",
  },
] as const;

const STANDARDS_FR = [
  {
    title: "Respecter les personnes dans chaque souvenir",
    body: "N’harcelez pas, ne menacez pas, n’humiliez pas et ne ciblez pas des supporters, des clubs ou des communautés.",
  },
  {
    title: "Aucun contenu haineux, violent ou exploitant",
    body: "Les souvenirs ne doivent pas glorifier la violence, les discours haineux, l’exploitation ou les comportements dangereux.",
  },
  {
    title: "Des publications légales et authentiques",
    body: "Ne publiez pas de contenu illégal, d’arnaques, de fraude, de spam ou de fausses informations délibérées.",
  },
  {
    title: "Protéger la vie privée",
    body: "Évitez de partager des informations privées, des coordonnées personnelles ou du contenu qui empiète sur la vie privée de quelqu’un.",
  },
  {
    title: "Pas de contenu sexuel ou restreint",
    body: "La nudité, l’activité sexuelle et la promotion de produits réglementés ne sont pas autorisées dans les souvenirs.",
  },
] as const;

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default async function CommunityStandardsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const lang = getMemoriesLang(await searchParams);
  const standards = lang === "fr" ? STANDARDS_FR : STANDARDS_EN;
  const t = {
    back: lang === "fr" ? "Souvenirs" : "Memories",
    eyebrow: lang === "fr" ? "Standards de la communauté" : "Community Standards",
    title:
      lang === "fr"
        ? "Les règles qui garantissent des souvenirs sûrs à partager."
        : "The rules that keep memories safe to share.",
    intro:
      lang === "fr"
        ? "L'Aiguille est conçu pour les souvenirs de match, les photos, l'ambiance et les expériences partagées. Les signalements nous aident à examiner les contenus qui n'ont peut-être pas leur place ici."
        : "L'Aiguille is built for matchday memories, photos, atmosphere, and shared experiences. Reports help us review content that may not belong here.",
    topics: lang === "fr" ? "Sujets" : "Topics",
    standard: lang === "fr" ? "Standard" : "Standard",
  };

  return (
    <article className="max-w-5xl space-y-8 font-ticker text-sm text-white/82">
      <header className="space-y-5">
        <div>
          <Link
            href={lang === "fr" ? "/memories?lang=fr" : "/memories"}
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.2em] text-white/68 transition-colors hover:border-white/14 hover:bg-white/[0.04] hover:text-white"
          >
            <span aria-hidden>←</span>
            <span>{t.back}</span>
          </Link>
        </div>

        <section className="overflow-hidden rounded-[32px] border border-white/10 bg-white/[0.03] p-6 shadow-[0_24px_60px_-28px_rgba(0,0,0,0.48)] backdrop-blur-xl md:p-8">
          <p className="text-[10px] uppercase tracking-[0.24em] text-white/45">
            {t.eyebrow}
          </p>
          <h1 className="mt-3 max-w-3xl text-[clamp(2.3rem,5vw,4.2rem)] font-bold leading-[0.95] tracking-tight text-white/92">
            {t.title}
          </h1>
          <p className="mt-4 max-w-2xl text-[0.98rem] leading-relaxed text-white/68">
            {t.intro}
          </p>

          <div className="mt-6 flex flex-wrap gap-2">
            {standards.map((item, index) => {
              const anchor = slugify(item.title);
              return (
                <a
                  key={item.title}
                  href={`#${anchor}`}
                  className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] text-white/72 transition-colors hover:border-white/14 hover:bg-white/[0.04] hover:text-white"
                >
                  <span className="font-medium text-white/45">
                    {(index + 1).toString().padStart(2, "0")}
                  </span>
                  <span className="line-clamp-1">{item.title}</span>
                </a>
              );
            })}
          </div>
        </section>
      </header>

      <div className="grid gap-5 xl:grid-cols-[minmax(16rem,0.8fr)_minmax(0,1.7fr)]">
        <aside className="self-start xl:sticky xl:top-6">
          <section className="rounded-[28px] border border-white/10 bg-white/[0.03] p-5 shadow-[0_24px_60px_-28px_rgba(0,0,0,0.45)] backdrop-blur-xl">
            <p className="text-[10px] uppercase tracking-[0.24em] text-white/45">
              {t.topics}
            </p>
            <div className="mt-4 space-y-2">
              {standards.map((item, index) => {
                const anchor = slugify(item.title);
                return (
                  <a
                    key={item.title}
                    href={`#${anchor}`}
                    className="flex items-start gap-3 rounded-2xl px-3 py-2.5 text-white/70 transition-colors hover:bg-white/[0.04] hover:text-white"
                  >
                    <span className="mt-0.5 inline-flex h-6 min-w-6 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] px-1.5 text-[10px] font-medium text-white/52">
                      {index + 1}
                    </span>
                    <span className="text-sm leading-relaxed text-white/74">
                      {item.title}
                    </span>
                  </a>
                );
              })}
            </div>
          </section>
        </aside>

        <section className="space-y-4">
          {standards.map((item, index) => {
            const anchor = slugify(item.title);
            return (
              <section
                id={anchor}
                key={item.title}
                className="rounded-[28px] border border-white/10 bg-white/[0.03] p-5 shadow-[0_24px_60px_-28px_rgba(0,0,0,0.45)] backdrop-blur-xl md:p-6"
              >
                <div className="flex items-start gap-4">
                  <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-sm font-bold tracking-tight text-white/92">
                    {(index + 1).toString().padStart(2, "0")}
                  </div>

                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-[0.22em] text-white/45">
                      {t.standard} {index + 1}
                    </p>
                    <h2 className="mt-2 text-[1.45rem] font-bold leading-tight tracking-tight text-white/92 md:text-[1.7rem]">
                      {item.title}
                    </h2>
                    <p className="mt-3 max-w-2xl text-[0.96rem] leading-relaxed text-white/68">
                      {item.body}
                    </p>
                  </div>
                </div>
              </section>
            );
          })}
        </section>
      </div>
    </article>
  );
}
