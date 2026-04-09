import Link from "next/link";
import { notFound } from "next/navigation";

import { LocalSetupHint } from "@/components/aiguille/local-setup-hint";
import { isDatabaseConfigured } from "@/lib/is-database-configured";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

function competitionLabel(c: "LIGUE_1" | "CHAMPIONS_LEAGUE") {
  return c === "LIGUE_1" ? "Ligue 1" : "Champions League";
}

function formatKickoff(iso: Date) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
    iso,
  );
}

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  if (!isDatabaseConfigured()) {
    return { title: "Memory" };
  }
  const memory = await prisma.memory.findUnique({
    where: { id },
    include: {
      match: {
        select: { team1Name: true, team2Name: true },
      },
    },
  });
  if (!memory) return { title: "Memory" };
  return {
    title: `${memory.match.team1Name} vs ${memory.match.team2Name}`,
  };
}

export default async function MemoryDetailPage({ params }: Props) {
  if (!isDatabaseConfigured()) {
    return (
      <div className="space-y-6">
        <LocalSetupHint />
        <Link
          href="/memories"
          className="text-xs uppercase tracking-[0.2em] text-white/50 hover:text-white/80"
        >
          ← Memories
        </Link>
      </div>
    );
  }

  const { id } = await params;
  const memory = await prisma.memory.findUnique({
    where: { id },
    include: {
      match: true,
      profile: { select: { handle: true, displayName: true } },
    },
  });

  if (!memory) notFound();

  const m = memory.match;
  const score =
    m.score1 != null && m.score2 != null
      ? `${m.score1}–${m.score2}`
      : "vs";

  return (
    <article className="text-sm space-y-6 max-w-xl">
      <header className="space-y-2">
        <p className="text-[10px] uppercase tracking-[0.25em] text-white/45">
          {formatKickoff(m.playAt)} · {competitionLabel(m.competition)} ·{" "}
          {m.seasonLabel}
        </p>
        <h1 className="font-display text-3xl md:text-4xl text-white leading-tight">
          {m.team1Name} {score} {m.team2Name}
        </h1>
        <p className="text-white/60">
          Rated{" "}
          <span className="text-white font-medium">{memory.rating} / 5</span>
        </p>
      </header>
      <p className="text-white/85 leading-relaxed whitespace-pre-wrap text-base">
        {memory.description}
      </p>
      <p className="text-xs text-white/45">
        By{" "}
        <Link
          href={`/profiles/${memory.profile.handle}`}
          className="text-white/80 underline underline-offset-4 decoration-white/25"
        >
          {memory.profile.displayName ?? `@${memory.profile.handle}`}
        </Link>
      </p>
      <p className="text-xs">
        <Link
          href="/memories"
          className="text-white/50 hover:text-white/80 uppercase tracking-[0.2em]"
        >
          ← Memories
        </Link>
      </p>
    </article>
  );
}
