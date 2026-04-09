export function LocalSetupHint() {
  return (
    <div className="mb-8 rounded-xl border border-amber-400/35 bg-amber-950/40 px-5 py-4 text-sm text-amber-100/95">
      <p className="font-display text-lg text-white mb-2">
        Configure your database
      </p>
      <p className="text-white/75 leading-relaxed mb-3">
        <code className="text-white/90">DATABASE_URL</code> is missing, so the
        feed cannot load. Copy{" "}
        <code className="text-white/90">.env.example</code> to{" "}
        <code className="text-white/90">.env.local</code>, set{" "}
        <code className="text-white/90">DATABASE_URL</code> and run{" "}
        <code className="text-white/90">npx prisma db push</code>.
      </p>
      <p className="text-xs text-white/50 font-mono leading-relaxed">
        Example (Docker):{" "}
        <span className="text-white/65">
          docker run --name aiguille-pg -e POSTGRES_PASSWORD=postgres -e
          POSTGRES_DB=aiguille -p 5432:5432 -d postgres:16
        </span>
      </p>
    </div>
  );
}
