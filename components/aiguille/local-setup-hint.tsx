"use client";

import { useSearchParams } from "next/navigation";

export function LocalSetupHint() {
  const searchParams = useSearchParams();
  const lang = searchParams.get("lang") === "fr" ? "fr" : "en";
  const t = {
    title: lang === "fr" ? "Configure ta base de données" : "Configure your database",
    body:
      lang === "fr"
        ? (
            <>
              <code className="text-white/90">DATABASE_URL</code> est absent, donc le
              feed ne peut pas se charger. Copie{" "}
              <code className="text-white/90">.env.example</code> vers{" "}
              <code className="text-white/90">.env.local</code>, renseigne{" "}
              <code className="text-white/90">DATABASE_URL</code> et lance{" "}
              <code className="text-white/90">npx prisma db push</code>.
            </>
          )
        : (
            <>
              <code className="text-white/90">DATABASE_URL</code> is missing, so the
              feed cannot load. Copy{" "}
              <code className="text-white/90">.env.example</code> to{" "}
              <code className="text-white/90">.env.local</code>, set{" "}
              <code className="text-white/90">DATABASE_URL</code> and run{" "}
              <code className="text-white/90">npx prisma db push</code>.
            </>
          ),
    example: lang === "fr" ? "Exemple (Docker):" : "Example (Docker):",
  };

  return (
    <div className="mb-8 rounded-xl border border-amber-400/35 bg-amber-950/40 px-5 py-4 text-sm text-amber-100/95">
      <p className="mb-2 font-ticker text-lg font-bold leading-[0.95] tracking-tight text-white">
        {t.title}
      </p>
      <p className="text-white/75 leading-relaxed mb-3">
        {t.body}
      </p>
      <p className="text-xs text-white/50 font-mono leading-relaxed">
        {t.example}{" "}
        <span className="text-white/65">
          docker run --name aiguille-pg -e POSTGRES_PASSWORD=postgres -e
          POSTGRES_DB=aiguille -p 5432:5432 -d postgres:16
        </span>
      </p>
    </div>
  );
}
