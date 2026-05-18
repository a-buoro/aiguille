"use client";

import Image from "next/image";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";

export function LandingHero({ lang = "en" }: { lang?: "en" | "fr" }) {
  const { status } = useSession();
  const buildSignInHref = (params: Record<string, string>) => {
    const next = new URLSearchParams(params);
    return `/memories/sign-in?${next.toString()}`;
  };
  const t = {
    navMemories: lang === "fr" ? "Souvenirs" : "Memories",
    navLogin: lang === "fr" ? "Connexion" : "Log in",
    navSignOut: lang === "fr" ? "Déconnexion" : "Sign out",
    navAbout: lang === "fr" ? "À propos" : "About",
    slogan:
      lang === "fr"
        ? "<LES PLUS GRANDES VICTOIRES, POUR TOUJOURS>"
        : "<THE GREATEST VICTORIES, FOREVER>",
    body:
      lang === "fr"
        ? "Chaque événement sportif raconte une histoire. Garde la tienne vivante."
        : "Every sporting event tells a story. Keep yours alive.",
    open: lang === "fr" ? "Découvrir les souvenirs" : "Discover memories",
    share: lang === "fr" ? "Partager" : "Share one",
    primaryNav: lang === "fr" ? "Navigation principale" : "Primary",
  };
  const memoriesHref = lang === "fr" ? "/memories?lang=fr" : "/memories";
  const loginHref = buildSignInHref(
    lang === "fr" ? { lang: "fr", returnTo: "/?lang=fr" } : { returnTo: "/" },
  );
  const signOutCallbackUrl = lang === "fr" ? "/?lang=fr" : "/";
  const aboutHref = lang === "fr" ? "/memories/about?lang=fr" : "/memories/about";
  const newMemoryParams = new URLSearchParams();
  if (lang === "fr") newMemoryParams.set("lang", "fr");
  newMemoryParams.set("signInBack", lang === "fr" ? "/?lang=fr" : "/");
  const newMemoryHref = `/memories/new?${newMemoryParams.toString()}`;

  return (
    <main className="min-h-screen bg-[var(--aiguille-green)] text-white">
      <header className="fixed left-0 right-0 top-0 z-50 flex items-start justify-between gap-4 px-4 py-4 sm:items-center sm:px-5 sm:py-5 md:px-10 md:py-6">
        <span className="font-ticker text-[11px] font-semibold uppercase tracking-[0.22em] text-white/90">
          L&apos;Aiguille
        </span>
        <nav
          className="flex max-w-[14rem] flex-wrap items-center justify-end gap-x-4 gap-y-2 text-right font-sans text-[10px] font-medium uppercase tracking-[0.16em] text-white/80 sm:max-w-none sm:gap-8 sm:text-[11px] sm:tracking-[0.2em]"
          aria-label={t.primaryNav}
        >
          <Link
            href={memoriesHref}
            className="transition-opacity duration-200 hover:opacity-100 hover:text-white"
          >
            {t.navMemories}
          </Link>
          {status === "authenticated" ? (
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: signOutCallbackUrl })}
              className="transition-opacity duration-200 hover:opacity-100 hover:text-white"
            >
              {t.navSignOut}
            </button>
          ) : (
            <Link
              href={loginHref}
              className="transition-opacity duration-200 hover:opacity-100 hover:text-white"
            >
              {t.navLogin}
            </Link>
          )}
          <Link
            href={aboutHref}
            className="transition-opacity duration-200 hover:opacity-100 hover:text-white"
          >
            {t.navAbout}
          </Link>
        </nav>
      </header>

      <section className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 pb-14 pt-32 sm:px-5 md:px-10 md:pb-20 md:pt-32 lg:px-14">
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="relative size-full min-h-[100vh]">
            <Image
              src="/images/landing-hero-field.png"
              alt=""
              fill
              priority
              className="aiguille-landing-bg-zoom grayscale object-cover object-[center_62%]"
              sizes="100vw"
            />
          </div>
        </div>
        <div
          className="absolute inset-0 bg-[color-mix(in_oklab,var(--aiguille-green)_58%,transparent)] mix-blend-multiply"
          aria-hidden
        />
        <div
          className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_100%,rgba(255,255,255,0.09),transparent_45%),linear-gradient(180deg,#254330cc_0%,#1d3426d9_42%,#14251beb_100%)]"
          aria-hidden
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#1b3022]/96 via-[#1b3022]/76 to-[#1b3022]/38"
          aria-hidden
        />
        <div className="absolute inset-0 bg-[radial-gradient(80%_60%_at_50%_100%,rgba(0,0,0,0.48),transparent)]" aria-hidden />

        <div className="relative z-10 mx-auto flex w-full max-w-[56rem] -translate-y-4 flex-col items-center text-center md:-translate-y-6 lg:-translate-y-8">
          <p className="aiguille-fade-up max-w-[20rem] font-sans text-[10px] font-semibold uppercase tracking-[0.28em] text-white/65 sm:text-[11px] sm:tracking-[0.38em] md:text-xs">
            {t.slogan}
          </p>
          <h1
            className="aiguille-fade-up mt-4 font-ticker text-[clamp(3rem,18vw,7.5rem)] font-bold leading-[0.92] tracking-tight text-white"
            style={{ animationDelay: "70ms" }}
          >
            L&apos;Aiguille
          </h1>
          <p
            className="aiguille-fade-up mt-5 max-w-xl font-sans text-base leading-relaxed text-white/78 md:text-lg md:leading-relaxed"
            style={{ animationDelay: "130ms" }}
          >
            {t.body}
          </p>
          <div
            className="aiguille-fade-up mt-8 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:gap-4"
            style={{ animationDelay: "190ms" }}
          >
            <Link
              href={memoriesHref}
              className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-white/90 bg-white px-6 py-3 font-sans text-xs font-semibold uppercase tracking-[0.18em] text-[var(--aiguille-green)] transition-[transform,background-color,color] duration-300 hover:bg-transparent hover:text-white active:scale-[0.98] md:rounded-3xl md:tracking-[0.2em]"
            >
              {t.open}
            </Link>
            <Link
              href={newMemoryHref}
              className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-white/40 bg-white/10 px-6 py-3 font-sans text-xs font-semibold uppercase tracking-[0.18em] text-white transition-[transform,background-color,border-color,color] duration-300 hover:border-white/90 hover:bg-white/18 hover:text-white active:scale-[0.98] md:rounded-3xl md:tracking-[0.2em]"
            >
              {t.share}
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
