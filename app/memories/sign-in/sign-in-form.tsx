"use client";

import { signIn } from "next-auth/react";
import { Mail } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { BackLink } from "@/components/aiguille/back-link";

type SignInFormProps = {
  googleSignInReady?: boolean;
  /** Show developer-only Google OAuth setup hints. */
  showDevHints?: boolean;
};

export function SignInForm({
  googleSignInReady = false,
  showDevHints = false,
}: SignInFormProps) {
  const searchParams = useSearchParams();
  const lang = searchParams.get("lang") === "fr" ? "fr" : "en";
  const callbackUrl = searchParams.get("callbackUrl") ?? "/memories";
  const returnTo = searchParams.get("returnTo");

  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<
    "idle" | "sending" | "sent" | "error"
  >("idle");
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);

  const showGoogle = googleSignInReady || showDevHints;

  async function onGoogleSignIn() {
    if (!googleSignInReady) return;
    setGoogleLoading(true);
    setErrorDetail(null);
    await signIn("google", { callbackUrl });
  }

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
    "w-full rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-white/25 focus:outline-none focus:ring-2 focus:ring-white/15";
  const defaultBackHref = lang === "fr" ? "/memories?lang=fr" : "/memories";
  const backHref =
    returnTo && returnTo.startsWith("/")
      ? returnTo
      : callbackUrl.startsWith("/")
        ? callbackUrl
        : defaultBackHref;

  const t =
    lang === "fr"
      ? {
          account: "Compte",
          title: "Connexion",
          introGoogle:
            "Choisis Google ou un lien magique par email — sans mot de passe.",
          introEmail: "Un lien magique par email, sans mot de passe.",
          google: "Continuer avec Google",
          or: "ou",
          emailSection: "Par email",
          emailHint: "Nous t’envoyons un lien de connexion unique.",
          sentTitle: "Lien envoyé",
          sentBody:
            "Ouvre ta boîte mail et clique sur le lien pour te connecter. Tu peux fermer cet onglet.",
          email: "Adresse email",
          sending: "Envoi…",
          emailMe: "Recevoir le lien",
          devSetupTitle: "Configurer Google (dev)",
          devSetupBody:
            "Ajoute GOOGLE_CLIENT_ID et GOOGLE_CLIENT_SECRET dans .env.local, puis redémarre npm run dev. URI de redirection : http://localhost:3000/api/auth/callback/google",
          smtp:
            "Impossible d’envoyer l’email. Vérifie SMTP (EMAIL_SERVER, EMAIL_FROM) et que Mailpit tourne (",
          denied:
            "Connexion refusée. Réessaie ou consulte les logs serveur.",
          wrong: "Un problème est survenu",
          wrong2: "En local, lance",
          andRestart: "et redémarre",
          requestFailed:
            "Échec de la requête. En local, lance Mailpit et vérifie EMAIL_SERVER dans",
        }
      : {
          account: "Account",
          title: "Sign in",
          introGoogle: "Use Google or a magic email link — no password.",
          introEmail: "A magic link by email. No password.",
          google: "Continue with Google",
          or: "or",
          emailSection: "By email",
          emailHint: "We’ll send you a one-time sign-in link.",
          sentTitle: "Link sent",
          sentBody:
            "Open your inbox and tap the sign-in link. You can close this tab.",
          email: "Email address",
          sending: "Sending…",
          emailMe: "Email me a link",
          devSetupTitle: "Set up Google (dev)",
          devSetupBody:
            "Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to .env.local, then restart npm run dev. Redirect URI: http://localhost:3000/api/auth/callback/google",
          smtp:
            "Could not send the email. Check SMTP (EMAIL_SERVER, EMAIL_FROM) and that Mailpit is running (",
          denied: "Sign-in was denied. Try again or check server logs.",
          wrong: "Something went wrong",
          wrong2: "For local email, run",
          andRestart: "and restart",
          requestFailed:
            "Request failed. For local dev, run Mailpit and confirm EMAIL_SERVER in",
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
    <div className="flex max-w-md flex-col gap-7 text-sm">
      <BackLink href={backHref} label={backLabel} />

      <header className="space-y-2">
        <p className="text-[10px] font-medium uppercase tracking-[0.32em] text-white/45">
          {t.account}
        </p>
        <h1 className="font-ticker text-[1.75rem] font-bold leading-[0.95] tracking-tight text-white md:text-[2rem]">
          {t.title}
        </h1>
        <p className="text-[0.92rem] leading-relaxed text-white/60">
          {showGoogle ? t.introGoogle : t.introEmail}
        </p>
      </header>

      {status === "sent" ? (
        <section
          className="rounded-2xl border border-white/12 bg-white/[0.05] p-5"
          aria-live="polite"
        >
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.06]">
            <Mail className="h-4 w-4 text-white/80" aria-hidden />
          </div>
          <p className="font-ticker text-lg font-semibold tracking-tight text-white">
            {t.sentTitle}
          </p>
          <p className="mt-2 leading-relaxed text-white/65">{t.sentBody}</p>
        </section>
      ) : (
        <div className="space-y-5">
          {showGoogle ? (
            <section className="space-y-3" aria-label={t.google}>
              <button
                type="button"
                onClick={onGoogleSignIn}
                disabled={
                  !googleSignInReady || googleLoading || status === "sending"
                }
                className="flex min-h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-white/20 bg-white px-4 py-2.5 text-sm font-semibold text-[#1b3022] shadow-[0_8px_24px_-12px_rgba(0,0,0,0.45)] transition-[transform,background-color,opacity] hover:bg-white/95 active:scale-[0.99] disabled:cursor-not-allowed disabled:border-white/10 disabled:bg-white/20 disabled:text-white/50 disabled:shadow-none disabled:active:scale-100"
              >
                <GoogleMark muted={!googleSignInReady} />
                {googleLoading
                  ? lang === "fr"
                    ? "Redirection…"
                    : "Redirecting…"
                  : t.google}
              </button>

              {showDevHints && !googleSignInReady ? (
                <details className="group rounded-xl border border-amber-200/15 bg-amber-100/[0.04] text-left">
                  <summary className="cursor-pointer list-none px-3.5 py-2.5 text-[11px] font-medium uppercase tracking-[0.14em] text-amber-100/70 [&::-webkit-details-marker]:hidden">
                    <span className="flex items-center justify-between gap-2">
                      {t.devSetupTitle}
                      <span className="text-amber-100/40 transition-transform group-open:rotate-180">
                        ▾
                      </span>
                    </span>
                  </summary>
                  <p className="border-t border-amber-200/10 px-3.5 pb-3 pt-2 text-[11px] leading-relaxed text-white/50">
                    {t.devSetupBody}
                  </p>
                </details>
              ) : null}
            </section>
          ) : null}

          {showGoogle ? <OrDivider label={t.or} /> : null}

          <section
            className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.025] p-4 sm:p-5"
            aria-labelledby="sign-in-email-heading"
          >
            <div id="sign-in-email-heading" className="space-y-0.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/50">
                {t.emailSection}
              </p>
              <p className="text-[12px] leading-relaxed text-white/45">
                {t.emailHint}
              </p>
            </div>

            <form onSubmit={onSubmit} className="space-y-3">
              <label className="block space-y-1.5">
                <span className="sr-only">{t.email}</span>
                <input
                  type="email"
                  name="email"
                  required
                  autoComplete="email"
                  placeholder={t.email}
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className={field}
                />
              </label>
              <button
                type="submit"
                disabled={status === "sending" || googleLoading}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/35 bg-transparent px-4 py-2.5 text-sm font-semibold text-white transition-[background-color,border-color] hover:border-white/55 hover:bg-white/[0.06] disabled:opacity-50"
              >
                <Mail className="h-4 w-4 opacity-70" aria-hidden />
                {status === "sending" ? t.sending : t.emailMe}
              </button>
              {status === "error" ? (
                <ErrorMessage errorDetail={errorDetail} t={t} />
              ) : null}
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

function OrDivider({ label }: { label: string }) {
  return (
    <div
      className="flex items-center gap-3"
      role="separator"
      aria-label={label}
    >
      <span className="h-px flex-1 bg-white/10" />
      <span className="shrink-0 text-[10px] font-medium uppercase tracking-[0.24em] text-white/35">
        {label}
      </span>
      <span className="h-px flex-1 bg-white/10" />
    </div>
  );
}

function ErrorMessage({
  errorDetail,
  t,
}: {
  errorDetail: string | null;
  t: Record<string, string>;
}) {
  return (
    <div
      className="rounded-xl border border-red-400/20 bg-red-950/30 px-3 py-2.5 text-xs leading-relaxed text-red-200/90"
      role="alert"
    >
      {errorDetail === "EmailSignin" || errorDetail === "Configuration" ? (
        <p>
          {t.smtp}
          <code className="text-red-100/80">npm run mailpit</code>).
        </p>
      ) : errorDetail === "AccessDenied" ? (
        <p>{t.denied}</p>
      ) : errorDetail ? (
        <p>
          {t.wrong} ({errorDetail}). {t.wrong2}{" "}
          <code className="text-red-100/80">npm run mailpit</code> {t.andRestart}{" "}
          <code className="text-red-100/80">npm run dev</code>.
        </p>
      ) : (
        <p>
          {t.requestFailed}{" "}
          <code className="text-red-100/80">.env.local</code>.
        </p>
      )}
    </div>
  );
}

function GoogleMark({ muted = false }: { muted?: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      aria-hidden
      className={muted ? "opacity-40" : undefined}
    >
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}
