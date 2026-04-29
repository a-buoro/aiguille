"use client";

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
  const newMemoryHref = lang === "fr" ? "/memories/new?lang=fr" : "/memories/new";

  return (
    <main className="min-h-screen bg-[var(--aiguille-green)] text-white">
      <header className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-5 py-5 md:px-10 md:py-6">
        <span className="font-ticker text-[11px] font-semibold uppercase tracking-[0.22em] text-white/90">
          L&apos;Aiguille
        </span>
        <nav
          className="flex items-center gap-8 font-sans text-[11px] font-medium uppercase tracking-[0.2em] text-white/80"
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

      <section className="relative flex min-h-screen flex-col items-center justify-center px-5 pb-14 pt-28 md:px-10 md:pb-20 md:pt-32 lg:px-14">
        <div
          className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_100%,rgba(255,255,255,0.08),transparent_45%),linear-gradient(180deg,#254330_0%,#1d3426_42%,#14251b_100%)]"
          aria-hidden
        />
        <div
          className="absolute inset-0 opacity-70"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)",
            backgroundSize: "72px 72px",
            maskImage: "linear-gradient(to bottom, transparent 8%, black 28%, black 78%, transparent 100%)",
          }}
          aria-hidden
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#1b3022] via-[#1b3022]/78 to-[#1b3022]/35"
          aria-hidden
        />
        <div className="absolute inset-0 bg-[radial-gradient(80%_60%_at_50%_100%,rgba(0,0,0,0.45),transparent)]" aria-hidden />

        <div className="relative z-10 mx-auto flex w-full max-w-[56rem] -translate-y-4 flex-col items-center text-center md:-translate-y-6 lg:-translate-y-8">
          <p className="aiguille-fade-up font-sans text-[11px] font-semibold uppercase tracking-[0.38em] text-white/65 md:text-xs">
            {t.slogan}
          </p>
          <h1
            className="aiguille-fade-up mt-4 font-ticker text-[clamp(3.25rem,11vw,7.5rem)] font-bold leading-[0.92] tracking-tight text-white"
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
            className="aiguille-fade-up mt-8 flex flex-wrap items-center justify-center gap-4"
            style={{ animationDelay: "190ms" }}
          >
            <Link
              href={memoriesHref}
              className="inline-flex items-center justify-center rounded-2xl md:rounded-3xl border border-white/90 bg-white px-6 py-3 font-sans text-xs font-semibold uppercase tracking-[0.2em] text-[var(--aiguille-green)] transition-[transform,background-color,color] duration-300 hover:bg-transparent hover:text-white active:scale-[0.98]"
            >
              {t.open}
            </Link>
            <Link
              href={newMemoryHref}
              className="inline-flex items-center justify-center rounded-2xl md:rounded-3xl border border-white/40 bg-white/10 px-6 py-3 font-sans text-xs font-semibold uppercase tracking-[0.2em] text-white transition-[transform,background-color,border-color,color] duration-300 hover:border-white/90 hover:bg-white/18 hover:text-white active:scale-[0.98]"
            >
              {t.share}
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
