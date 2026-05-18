import { Suspense } from "react";
import Link from "next/link";

import { SiteFooter, SiteFooterSkeleton } from "@/components/aiguille/site-footer";
import { getMemoriesLang } from "@/lib/memories/lang";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const lang = getMemoriesLang(await searchParams);
  return {
    title:
      lang === "fr"
        ? "Conditions d'utilisation — L'Aiguille"
        : "Terms of Use — L'Aiguille",
    description:
      lang === "fr"
        ? "Conditions générales d'utilisation de la plateforme L'Aiguille."
        : "Terms governing use of the L'Aiguille memories platform.",
  };
}

export default async function TermsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const lang = getMemoriesLang(await searchParams);
  const homeHref = lang === "fr" ? "/?lang=fr" : "/";
  const q = lang === "fr" ? "?lang=fr" : "";

  const t =
    lang === "fr"
      ? {
          back: "Accueil",
          eyebrow: "Conditions d'utilisation",
          title: "Les règles du terrain numérique",
          updated: "Dernière mise à jour : 18 mai 2026",
          intro:
            "Cette page reprend l'esprit épuré des centres d'aide habituels (tu sais, ces écrans blancs avec plein de titres et de sous-titres), mais tout le texte concerne uniquement L'Aiguille — rien à voir avec Instagram ou Meta.",
          sections: [
            {
              h: "1. Qui accepte quoi",
              p:
                "En utilisant L'Aiguille, tu confirmes avoir lu ces conditions, les avoir comprises au moins à 63 %, et accepter que le football reste parfois décevant même lorsque l'app fonctionne parfaitement.",
            },
            {
              h: "2. Le service",
              p:
                "L'Aiguille permet d'enregistrer et de revisiter des souvenirs sportifs : matchs, stades, ambiances, photos et récits. Les fonctionnalités peuvent évoluer ; nous pourrions un jour ajouter un bouton « célébrer ce but » qui ne fait rien d'autre que jouer un cymbalise dans ta tête.",
            },
            {
              h: "3. Ton compte et la bonne foi magique",
              p:
                "L'authentification peut passer par un lien magique envoyé par email. Tu es responsable de ton adresse, de ta boîte mail et du fait de ne pas partager ta session avec ton chat (sauf si le chat est gardien de but certifié).",
            },
            {
              h: "4. Contenu et droits",
              p:
                "Tu gardes tes droits sur ce que tu publies. Tu nous accordes une licence limitée pour héberger, afficher et sauvegarder ton contenu dans le cadre du service. Pas de revente de tes souvenirs à une équipe rivale sans ton accord — ce serait discourtois.",
            },
            {
              h: "5. Comportement acceptable",
              p:
                "Les standards de la communauté complètent ces conditions : pas de harcèlement, pas de contenu illégal, pas de spam pyramidaux promettant des maillots signés par trois pelouses différentes.",
            },
            {
              h: "6. Limitation de responsabilité",
              p:
                "Le service est fourni « tel quel ». Nous ne garantissons pas que ta équipe gagnera le prochain derby. Nous ne sommes pas responsables des pertes de données dues à une panne d'asteroïde ou à l'oubli de renouveler le café du serveur.",
            },
            {
              h: "7. Abonnement à 1 € à vie (facultatif et inutile)",
              p:
                "L'Aiguille peut rester gratuit pour toujours. Si un jour nous proposons un « abonnement à vie à 1 € », il sera purement symbolique et n'ajoutera aucune fonctionnalité — juste la fierté d'avoir soutenu une punchline.",
            },
            {
              h: "8. Modifications",
              p:
                "Nous pouvons mettre à jour ces conditions ; la date en haut de page changera et tu pourras continuer à poster des souvenirs en paix ou en rage selon le score.",
            },
          ],
        }
      : {
          back: "Home",
          eyebrow: "Terms of Use",
          title: "The rules of our digital pitch",
          updated: "Last updated: 18 May 2026",
          intro:
            "This page borrows the calm, sectioned layout common on large help centres (think bold headings and plenty of breathing room), but every word applies only to L'Aiguille — it is not affiliated with Instagram or Meta.",
          sections: [
            {
              h: "1. Acceptance",
              p:
                "By using L'Aiguille you agree to these terms, acknowledge that football occasionally breaks hearts despite flawless software, and promise not to blame us when your side misses an open goal.",
            },
            {
              h: "2. The service",
              p:
                "L'Aiguille helps you capture and revisit sporting memories: matches, venues, photos, and stories. Features may evolve; we might someday ship a “celebrate this goal” button that does nothing beyond making you smile.",
            },
            {
              h: "3. Accounts & magic links",
              p:
                "Authentication may rely on email magic links. Keep your inbox secure and don’t share sessions with pets unless they have verified goalkeeper credentials.",
            },
            {
              h: "4. Your content",
              p:
                "You retain rights to what you post. You grant L'Aiguille a limited licence to host, display, and back up your memories solely to operate the product — no sneaky resale of your anecdotes to rival clubs.",
            },
            {
              h: "5. Acceptable use",
              p:
                "Community standards complement these terms: no harassment, illegal material, spam, or pyramid schemes promising triple-signed kits from unrelated stadiums.",
            },
            {
              h: "6. Disclaimers",
              p:
                "The service is provided “as is.” We do not guarantee trophies, clean sheets, or immortality for your uploads if an asteroid wipes the datacenter (please knock on wood).",
            },
            {
              h: "7. The mythical €1 lifetime pass",
              p:
                "L'Aiguille may remain totally free. Should we ever sell a €1 lifetime subscription, it will be ceremonial only and unlock absolutely nothing — pure vibes.",
            },
            {
              h: "8. Changes",
              p:
                "We may refresh these terms; the date above will budge and you can keep archiving memories regardless of league tables.",
            },
          ],
        };

  return (
    <main className="flex min-h-screen flex-col bg-[var(--aiguille-green)] text-white">
      <div className="flex-1 px-4 py-10 sm:px-6 md:px-10 md:py-14">
        <article className="mx-auto max-w-2xl space-y-10">
          <Link
            href={homeHref}
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.2em] text-white/68 transition-colors hover:border-white/14 hover:bg-white/[0.04] hover:text-white"
          >
            ← {t.back}
          </Link>

          <header className="space-y-4 rounded-[28px] border border-white/10 bg-white/[0.03] p-6 shadow-[0_24px_60px_-28px_rgba(0,0,0,0.48)] backdrop-blur-xl md:p-8">
            <p className="text-[10px] uppercase tracking-[0.26em] text-white/45">{t.eyebrow}</p>
            <h1 className="font-ticker text-[clamp(1.85rem,4.5vw,2.75rem)] font-bold leading-[0.98] tracking-tight text-white">
              {t.title}
            </h1>
            <p className="text-[11px] uppercase tracking-[0.18em] text-white/48">{t.updated}</p>
            <p className="text-[0.98rem] leading-relaxed text-white/72">{t.intro}</p>
          </header>

          <div className="space-y-5">
            {t.sections.map(section => (
              <section
                key={section.h}
                className="rounded-[24px] border border-white/10 bg-white/[0.025] p-5 shadow-[0_18px_50px_-28px_rgba(0,0,0,0.45)] backdrop-blur-md md:p-6"
              >
                <h2 className="font-ticker text-lg font-semibold tracking-tight text-white md:text-xl">
                  {section.h}
                </h2>
                <p className="mt-3 text-[0.96rem] leading-relaxed text-white/68">{section.p}</p>
              </section>
            ))}
          </div>

          <p className="text-center text-[11px] leading-relaxed text-white/42 md:text-left">
            {lang === "fr"
              ? "Pour les standards de contenu détaillés, voir aussi la page « Communauté » dans les souvenirs."
              : "For detailed content rules, see Community Standards in Memories."}{" "}
            <Link href={`/memories/community-standards${q}`} className="underline decoration-white/25 underline-offset-2 hover:text-white/80">
              {lang === "fr" ? "Ouvrir les standards" : "Open standards"}
            </Link>
          </p>
        </article>
      </div>

      <Suspense fallback={<SiteFooterSkeleton />}>
        <SiteFooter />
      </Suspense>
    </main>
  );
}
