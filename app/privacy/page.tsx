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
        ? "Politique de confidentialité — L'Aiguille"
        : "Privacy Policy — L'Aiguille",
    description:
      lang === "fr"
        ? "Comment L'Aiguille traite les données personnelles."
        : "How L'Aiguille handles personal data.",
  };
}

export default async function PrivacyPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const lang = getMemoriesLang(await searchParams);
  const homeHref = lang === "fr" ? "/?lang=fr" : "/";

  const t =
    lang === "fr"
      ? {
          back: "Accueil",
          eyebrow: "Confidentialité",
          title: "Ta vie privée, sans jargon Meta",
          updated: "Dernière mise à jour : 18 mai 2026",
          intro:
            "Cette politique adopte la même hiérarchie visuelle que les grands centres de confidentialité en ligne (titres nets, blocs aérés), mais elle décrit uniquement L'Aiguille. Ni Instagram ni Meta ne sont parties à ce texte.",
          sections: [
            {
              h: "1. Qui sommes-nous",
              p:
                "L'Aiguille est une plateforme de souvenirs sportifs. Les données sont traitées dans le seul but de faire fonctionner le service — pas pour revendre tes penchants tactiques à une marque de chips.",
            },
            {
              h: "2. Données collectées",
              p:
                "Selon ton usage : identifiants de compte, email pour la connexion par lien magique, données de base partagées lors d'une connexion via Google (nom, email, photo de profil), contenus que tu publies (textes, photos, métadonnées sportives), journaux techniques minimaux (erreurs, performances) et cookies/session nécessaires à la sécurité.",
            },
            {
              h: "3. Finalités",
              p:
                "Fournir et sécuriser le service, t'authentifier, afficher ton fil de souvenirs, prévenir les abus et améliorer la stabilité. Pas de profilage publicitaire revendu à des tiers.",
            },
            {
              h: "4. Base légale (si tu es dans l'UE)",
              p:
                "Exécution du contrat (te fournir L'Aiguille), intérêt légitime en matière de sécurité, et — le cas échéant — consentement pour des communications optionnelles si nous en ajoutons un jour.",
            },
            {
              h: "5. Conservation",
              p:
                "Nous gardons les données le temps nécessaire au fonctionnement du service et aux obligations légales. Tu peux demander la suppression de ton compte ou de contenus précis selon les fonctionnalités disponibles.",
            },
            {
              h: "6. Partage et sous-traitants",
              p:
                "Des prestataires techniques (hébergement, email transactionnel, analytics respectueux de la vie privée si activés) peuvent traiter des données pour notre compte, sous contrats conformes au RGPD lorsque applicable.",
            },
            {
              h: "7. Transferts internationaux",
              p:
                "Si des serveurs se trouvent hors de ton pays, nous mettons en place des garanties appropriées. Promis : aucune valise de données ne prend l'avion sans au moins une étiquette « fragile ».",
            },
            {
              h: "8. Tes droits",
              p:
                "Selon ta juridiction : accès, rectification, suppression, limitation, opposition et portabilité. Écris-nous via les canaux prévus sur le site ; nous répondrons sans délai astronomique.",
            },
            {
              h: "9. Enfants",
              p:
                "L'Aiguille ne vise pas les supporters en bas-âge sans supervision. Si tu es un parent et qu'un enfant a créé un compte par erreur, fais signe : nous réglerons ça plus vite qu'un arbitrage vidéo controversé.",
            },
            {
              h: "10. Contact",
              p:
                "Pour toute question sur cette politique, utilise les coordonnées affichées dans la section À propos ou les mentions légales du projet — nous sommes une petite équipe, pas un centre d'appel de 400 lignes.",
            },
          ],
        }
      : {
          back: "Home",
          eyebrow: "Privacy Policy",
          title: "Privacy without the Meta maze",
          updated: "Last updated: 18 May 2026",
          intro:
            "This policy mirrors the structured, reader-friendly layout common on major privacy hubs (clear headings, spaced sections), but it applies exclusively to L'Aiguille. Meta and Instagram are unrelated to this document.",
          sections: [
            {
              h: "1. Who we are",
              p:
                "L'Aiguille is a sporting memories platform. Data is processed solely to run the product — not to auction your tactical opinions to snack brands.",
            },
            {
              h: "2. Data we collect",
              p:
                "Depending on usage: account identifiers, email for magic-link sign-in, basic profile data shared when you sign in with Google (name, email, profile picture), content you upload (text, imagery, match metadata), minimal technical logs (errors, reliability), and cookies/sessions required for security.",
            },
            {
              h: "3. How we use data",
              p:
                "Operate and secure the service, authenticate you, render your memory timeline, detect abuse, and keep infrastructure stable. No creepy ad profiling sold downstream.",
            },
            {
              h: "4. Legal bases (EEA/UK visitors)",
              p:
                "Performance of the contract (giving you L'Aiguille), legitimate interests around safety, and consent where we introduce optional communications later.",
            },
            {
              h: "5. Retention",
              p:
                "We keep information only as long as needed for the service or legal duties. You may request account or specific content deletion subject to available tooling.",
            },
            {
              h: "6. Sharing & subprocessors",
              p:
                "Infrastructure vendors (hosting, transactional email, privacy-conscious analytics if enabled) may process data under agreements aligned with GDPR expectations.",
            },
            {
              h: "7. International transfers",
              p:
                "If servers live abroad, we rely on appropriate safeguards. No metaphorical luggage stuffed with personal data boards the plane without padding.",
            },
            {
              h: "8. Your rights",
              p:
                "Depending on jurisdiction: access, correction, deletion, restriction, objection, portability. Reach out via channels listed on the site — we’re small but responsive.",
            },
            {
              h: "9. Younger supporters",
              p:
                "L'Aiguille is not aimed at unsupervised kids. If a guardian spots an underage account by mistake, ping us — we’ll resolve it faster than a chaotic VAR review.",
            },
            {
              h: "10. Contact",
              p:
                "Questions about privacy? Use the contact hints from the About section or project imprint — we’re a compact squad, not a 400-seat call centre.",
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
        </article>
      </div>

      <Suspense fallback={<SiteFooterSkeleton />}>
        <SiteFooter />
      </Suspense>
    </main>
  );
}
