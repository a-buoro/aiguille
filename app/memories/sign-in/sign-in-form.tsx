"use client";

import { signIn } from "next-auth/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { BackLink } from "@/components/aiguille/back-link";

export function SignInForm() {
  const searchParams = useSearchParams();
  const lang = searchParams.get("lang") === "fr" ? "fr" : "en";
  const callbackUrl = searchParams.get("callbackUrl") ?? "/memories";
  const returnTo = searchParams.get("returnTo");

  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<
    "idle" | "sending" | "sent" | "error"
  >("idle");
  const [errorDetail, setErrorDetail] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    setErrorDetail(null);
    try {
      const res = await signIn("nodemailer", {
        email,
        redirect: false,
        callbackUrl,
      });
      if (res?.error) {
        setErrorDetail(res.error);
        setStatus("error");
        return;
      }
      setStatus("sent");
    } catch (e) {
      setErrorDetail(e instanceof Error ? e.message : "unknown_error");
      setStatus("error");
    }
  }

  const field =
    "w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2.5 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-white/35";
  const defaultBackHref = lang === "fr" ? "/memories?lang=fr" : "/memories";
  const backHref =
    returnTo && returnTo.startsWith("/")
      ? returnTo
      : callbackUrl.startsWith("/")
        ? callbackUrl
        : defaultBackHref;
  const t = {
    account: lang === "fr" ? "Compte" : "Account",
    title: lang === "fr" ? "Connexion" : "Sign in",
    intro:
      lang === "fr"
        ? "Nous t'enverrons un lien magique par email pour te connecter. Pas de mot de passe."
        : "We'll email you a magic link to sign in. No password.",
    sent:
      lang === "fr"
        ? "Vérifie ta boîte mail pour le lien de connexion. Tu peux fermer cet onglet."
        : "Check your inbox for the sign-in link. You can close this tab.",
    email: "Email",
    sending: lang === "fr" ? "Envoi..." : "Sending...",
    emailMe: lang === "fr" ? "M’envoyer un lien" : "Email me a link",
    smtp:
      lang === "fr"
        ? "Impossible d'envoyer l'email. Vérifie les réglages SMTP (EMAIL_SERVER, EMAIL_FROM) et que Mailpit tourne bien ("
        : "Could not send the email. Check SMTP settings (EMAIL_SERVER, EMAIL_FROM) and that Mailpit is running (",
    denied:
      lang === "fr"
        ? "La connexion a été refusée. Réessaie ou vérifie les logs serveur."
        : "Sign-in was denied. Try again or check the server logs.",
    wrong:
      lang === "fr"
        ? "Un problème est survenu"
        : "Something went wrong",
    wrong2:
      lang === "fr"
        ? "Si tu utilises l'email en local, lance"
        : "If you use local email, run",
    andRestart: lang === "fr" ? "et redémarre" : "and restart",
    requestFailed:
      lang === "fr"
        ? "La requête a échoué. En local, lance Mailpit et vérifie EMAIL_SERVER dans"
        : "Request failed. For local dev, run Mailpit and confirm EMAIL_SERVER in",
  };

  function landingBackLabel(href: string): string {
    try {
      const u = new URL(href, "https://example.org");
      if (u.pathname === "/" || u.pathname === "") {
        return lang === "fr" ? "Accueil" : "Home";
      }
    } catch {
      /* ignore */
    }
    return lang === "fr" ? "Souvenirs" : "Memories";
  }

  const backLabel = landingBackLabel(backHref);

  return (
    <div className="text-sm space-y-6 max-w-md">
      <div>
        <p className="text-[10px] uppercase tracking-[0.3em] text-white/45 mb-2">
          {t.account}
        </p>
        <h1 className="font-ticker text-[1.65rem] font-bold leading-[0.95] tracking-tight text-white md:text-[2rem]">
          {t.title}
        </h1>
        <p className="mt-2 text-white/65 leading-relaxed">
          {t.intro}
        </p>
      </div>

      {status === "sent" ? (
        <p className="text-white/80 leading-relaxed">
          {t.sent}
        </p>
      ) : (
        <form onSubmit={onSubmit} className="space-y-3">
          <label className="block space-y-1">
            <span className="text-[10px] uppercase tracking-[0.2em] text-white/45">
              {t.email}
            </span>
            <input
              type="email"
              name="email"
              required
              autoComplete="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className={field}
            />
          </label>
          <button
            type="submit"
            disabled={status === "sending"}
            className="rounded-xl bg-white text-[#1b3022] px-5 py-2.5 text-sm font-semibold disabled:opacity-50 hover:bg-white/90 transition-colors w-full"
          >
            {status === "sending" ? t.sending : t.emailMe}
          </button>
          {status === "error" ? (
            <div className="space-y-1 text-xs text-red-300">
              {errorDetail === "EmailSignin" ||
              errorDetail === "Configuration" ? (
                <p>
                  {t.smtp}
                  <code className="text-red-200/90">npm run mailpit</code>).
                </p>
              ) : errorDetail === "AccessDenied" ? (
                <p>{t.denied}</p>
              ) : errorDetail ? (
                <p>
                  {t.wrong} ({errorDetail}). {t.wrong2}{" "}
                  <code className="text-red-200/90">npm run mailpit</code> {t.andRestart}{" "}
                  <code className="text-red-200/90">npm run dev</code>.
                </p>
              ) : (
                <p>
                  {t.requestFailed}{" "}
                  <code className="text-red-200/90">.env.local</code>.
                </p>
              )}
            </div>
          ) : null}
        </form>
      )}

      <BackLink href={backHref} label={backLabel} />
    </div>
  );
}
