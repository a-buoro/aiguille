import { getMemoriesLang } from "@/lib/memories/lang";

export const metadata = {
  title: "About",
  description: "About L'Aiguille",
};

export default async function AboutPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const lang = getMemoriesLang(await searchParams);
  const t = {
    title: lang === "fr" ? "À propos de L'Aiguille" : "About L'Aiguille",
    p1:
      lang === "fr"
        ? "L'Aiguille est un endroit pour archiver les souvenirs sportifs : les matches, l'atmosphère et les personnes qui ont partagé cette journée avec vous."
        : "L'Aiguille is a place to archive sporting memories: matches, atmosphere, and the people who shared the day with you.",
    p2:
      lang === "fr"
        ? "Le feed est chronologique par défaut, et vous pouvez l'affiner avec les filtres de la sidebar : équipes, stades, date et co-utilisateurs quand des souvenirs sont partagés."
        : "The feed is chronological by default, and you can refine it with filters from the sidebar: teams, stadiums, date, and co-users when memories are shared.",
    p3:
      lang === "fr"
        ? "D'autres fonctionnalités collaboratives autour des souvenirs arrivent progressivement."
        : "More collaborative memory features are being added incrementally.",
  };

  return (
    <article className="max-w-2xl space-y-5 text-sm text-white/85 leading-relaxed">
      <h1 className="font-ticker text-[1.65rem] font-bold leading-[0.95] tracking-tight text-white md:text-[2rem]">
        {t.title}
      </h1>
      <p>{t.p1}</p>
      <p>{t.p2}</p>
      <p className="text-white/60">{t.p3}</p>
    </article>
  );
}

