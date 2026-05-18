"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import type { MemoriesLang } from "@/lib/memories/lang";

function buildLangToggleHref(pathname: string, searchParams: URLSearchParams, lang: MemoriesLang) {
  const next = new URLSearchParams(searchParams.toString());
  if (lang === "fr") {
    next.delete("lang");
  } else {
    next.set("lang", "fr");
  }
  const qs = next.toString();
  return qs.length > 0 ? `${pathname}?${qs}` : pathname;
}

export function SiteFooterSkeleton() {
  return (
    <footer
      className="shrink-0 border-t border-white/[0.06] bg-[var(--aiguille-green)] px-4 pb-6 pt-8 sm:px-6 md:px-10 md:pb-8 md:pt-10"
      aria-hidden
    >
      <div className="mx-auto flex max-w-5xl min-h-[3.25rem] animate-pulse rounded-lg bg-white/[0.02]" />
    </footer>
  );
}

export function SiteFooter() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lang: MemoriesLang = searchParams.get("lang") === "fr" ? "fr" : "en";

  const q = lang === "fr" ? "?lang=fr" : "";
  const aboutHref = `/memories/about${q}`;
  const termsHref = `/terms${q}`;
  const privacyHref = `/privacy${q}`;
  const toggleHref = buildLangToggleHref(pathname, searchParams, lang);
  const toggleLabel = lang === "fr" ? "English" : "Français";

  const year = new Date().getFullYear();

  const t =
    lang === "fr"
      ? {
          about: "À propos",
          terms: "Conditions d'utilisation",
          privacy: "Confidentialité",
          langToggleAria: "Afficher le site en anglais",
          copyright: `© ${year} L'Aiguille. Tous droits réservés.`,
          joke:
            "L'Aiguille est entièrement gratuit — sauf si tu veux payer 1 € à vie pour un abonnement à vie qui ne change strictement rien.",
          navAria: "Pied de page",
        }
      : {
          about: "About",
          terms: "Terms of Use",
          privacy: "Privacy Policy",
          langToggleAria: "View the site in French",
          copyright: `© ${year} L'Aiguille. All rights reserved.`,
          joke:
            "L'Aiguille is totally free — unless you want to pay €1 once for a lifetime subscription that unlocks absolutely nothing extra.",
          navAria: "Footer",
        };

  const linkClass =
    "text-[10px] font-normal uppercase tracking-[0.12em] text-white/34 transition-colors hover:text-white/52";

  return (
    <footer className="shrink-0 border-t border-white/[0.06] bg-[var(--aiguille-green)] px-4 pb-6 pt-8 sm:px-6 md:px-10 md:pb-8 md:pt-10">
      <div className="mx-auto flex max-w-5xl flex-col gap-3">
        <nav
          className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 sm:justify-start sm:gap-x-5"
          aria-label={t.navAria}
        >
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 sm:justify-start">
            <Link href={aboutHref} className={linkClass}>
              {t.about}
            </Link>
            <span className="text-[10px] text-white/18" aria-hidden>
              ·
            </span>
            <Link href={termsHref} className={linkClass}>
              {t.terms}
            </Link>
            <span className="text-[10px] text-white/18" aria-hidden>
              ·
            </span>
            <Link href={privacyHref} className={linkClass}>
              {t.privacy}
            </Link>
          </div>
          <span className="hidden text-white/14 sm:inline sm:px-1" aria-hidden>
            ·
          </span>
          <Link
            href={toggleHref}
            hrefLang={lang === "fr" ? "en" : "fr"}
            aria-label={t.langToggleAria}
            className={`${linkClass} rounded-md border border-white/[0.07] bg-white/[0.02] px-2 py-1 hover:border-white/12`}
          >
            {toggleLabel}
          </Link>
        </nav>

        <p className="text-center font-sans text-[10px] leading-relaxed text-white/28 sm:text-left">
          {t.copyright}
        </p>
        <p className="max-w-2xl text-center font-sans text-[10px] italic leading-relaxed text-white/22 sm:text-left">
          {t.joke}
        </p>
      </div>
    </footer>
  );
}
