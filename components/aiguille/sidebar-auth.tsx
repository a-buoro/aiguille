"use client";

import { signOut, useSession } from "next-auth/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

export function SidebarAuth() {
  const { status } = useSession();
  const searchParams = useSearchParams();
  const lang = searchParams.get("lang") === "fr" ? "fr" : "en";
  const buildSignInHref = (params: Record<string, string>) => {
    const next = new URLSearchParams(params);
    return `/memories/sign-in?${next.toString()}`;
  };
  const t = {
    signOut: lang === "fr" ? "Déconnexion" : "Sign out",
    signIn: lang === "fr" ? "Connexion" : "Sign in",
  };
  const signInHref = buildSignInHref(
    lang === "fr"
      ? { lang: "fr", returnTo: "/memories?lang=fr" }
      : { returnTo: "/memories" },
  );
  const signOutCallbackUrl = lang === "fr" ? "/memories?lang=fr" : "/memories";

  if (status === "loading") {
    return <span className="text-white/40 text-[10px] uppercase tracking-widest">…</span>;
  }

  if (status === "authenticated") {
    return (
      <div className="flex items-center">
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: signOutCallbackUrl })}
          className="text-white/60 hover:text-white/90"
        >
          {t.signOut}
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center">
      <Link
        href={signInHref}
        className="text-white/60 hover:text-white/90"
      >
        {t.signIn}
      </Link>
    </div>
  );
}
