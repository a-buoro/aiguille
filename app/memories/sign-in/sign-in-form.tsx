"use client";

import { signIn } from "next-auth/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

export function SignInForm() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") ?? "/memories";

  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<
    "idle" | "sending" | "sent" | "error"
  >("idle");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    try {
      const res = await signIn("nodemailer", {
        email,
        redirect: false,
        callbackUrl,
      });
      if (res?.error) {
        setStatus("error");
        return;
      }
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  }

  const field =
    "w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2.5 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-white/35";

  return (
    <div className="text-sm space-y-6 max-w-md">
      <div>
        <p className="text-[10px] uppercase tracking-[0.3em] text-white/45 mb-2">
          Account
        </p>
        <h1 className="font-display text-3xl text-white">Sign in</h1>
        <p className="mt-2 text-white/65 leading-relaxed">
          We&apos;ll email you a magic link to sign in. No password.
        </p>
      </div>

      {status === "sent" ? (
        <p className="text-white/80 leading-relaxed">
          Check your inbox for the sign-in link. You can close this tab.
        </p>
      ) : (
        <form onSubmit={onSubmit} className="space-y-3">
          <label className="block space-y-1">
            <span className="text-[10px] uppercase tracking-[0.2em] text-white/45">
              Email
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
            {status === "sending" ? "Sending…" : "Email me a link"}
          </button>
          {status === "error" ? (
            <p className="text-xs text-red-300">
              Could not send the email. Check SMTP settings (EMAIL_SERVER,
              EMAIL_FROM).
            </p>
          ) : null}
        </form>
      )}

      <p className="text-xs text-white/45">
        <Link href="/memories" className="underline underline-offset-4 decoration-white/30">
          ← Memories
        </Link>
      </p>
    </div>
  );
}
