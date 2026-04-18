import Link from "next/link";
import { notFound } from "next/navigation";

import { LocalSetupHint } from "@/components/aiguille/local-setup-hint";
import { MemoryMediaCarousel } from "@/components/aiguille/memory-media-carousel";
import { RatingStars } from "@/components/aiguille/rating-stars";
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

function profileMonogram(value: string) {
  const cleaned = value.replace(/^@/, "").trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

function memoryCountLabel(count: number) {
  return `${count} ${count === 1 ? "memory" : "memories"}`;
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
      media: {
        where: { status: "READY" },
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          url: true,
          thumbUrl: true,
          smallUrl: true,
          mediumUrl: true,
          caption: true,
        },
      },
      profile: {
        select: {
          handle: true,
          displayName: true,
          bio: true,
          _count: { select: { memories: true } },
        },
      },
    },
  });

  if (!memory) notFound();

  const m = memory.match;
  const score =
    m.score1 != null && m.score2 != null
      ? `${m.score1}–${m.score2}`
      : "vs";
  const authorName = memory.profile.displayName ?? `@${memory.profile.handle}`;
  const authorHandle = `@${memory.profile.handle}`;
  const detailCards = [
    { label: "Competition", value: competitionLabel(m.competition) },
    { label: "Season", value: m.seasonLabel },
    { label: "Played", value: formatKickoff(m.playAt) },
    { label: m.roundTitle ? "Round" : "Result", value: m.roundTitle ?? score },
  ];

  return (
    <article className="max-w-5xl space-y-8 text-sm">
      <header className="space-y-5">
        <div>
          <Link
            href="/memories"
            className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.2em] text-white/68 transition-colors hover:border-white/18 hover:text-white"
          >
            <span aria-hidden>←</span>
            <span>Memories</span>
          </Link>
        </div>
        <p className="text-[10px] uppercase tracking-[0.25em] text-white/45">
          {formatKickoff(m.playAt)} · {competitionLabel(m.competition)} ·{" "}
          {m.seasonLabel}
        </p>
        <h1 className="font-ticker text-[clamp(2.1rem,4vw,3.65rem)] font-bold leading-[0.95] tracking-tight text-white">
          {m.team1Name} {score} {m.team2Name}
        </h1>
        <div className="flex flex-wrap items-center gap-3">
          <RatingStars rating={memory.rating} />
          <span className="text-white/20">·</span>
          <Link
            href={`/profiles/${memory.profile.handle}`}
            className="text-sm text-white/75 underline underline-offset-4 decoration-white/20 transition-colors hover:text-white"
          >
            {authorHandle}
          </Link>
        </div>
      </header>

      {memory.media.length > 0 ? <MemoryMediaCarousel media={memory.media} /> : null}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(18rem,0.95fr)]">
        <section className="rounded-[30px] border border-white/12 bg-white/[0.04] p-6 backdrop-blur-md md:p-7">
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/45">
            Description
          </p>
          <p className="mt-4 whitespace-pre-wrap text-base leading-relaxed text-white/85 md:text-[1.02rem]">
            {memory.description}
          </p>
        </section>

        <Link
          href={`/profiles/${memory.profile.handle}`}
          className="group block rounded-[28px] border border-white/12 bg-white/[0.04] p-5 backdrop-blur-md transition-[border-color,background-color,transform] duration-300 hover:border-white/20 hover:bg-white/[0.06] hover:translate-y-[-1px]"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.05] font-ticker text-sm font-bold uppercase tracking-[0.14em] text-white">
                {profileMonogram(authorName)}
              </div>
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-[0.2em] text-white/45">
                  Profile
                </p>
                <p className="mt-2 font-ticker text-xl font-bold leading-none tracking-tight text-white">
                  {authorName}
                </p>
                <p className="mt-1 text-sm text-white/58">
                  {authorHandle} · {memoryCountLabel(memory.profile._count.memories)}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-white/70">
                  {memory.profile.bio?.trim()
                    ? memory.profile.bio
                    : "Open this profile to browse every memory published by this supporter."}
                </p>
              </div>
            </div>
            <span className="mt-1 text-[11px] uppercase tracking-[0.18em] text-white/45 transition-colors group-hover:text-white/80">
              Open
            </span>
          </div>
        </Link>

        <section className="grid gap-3 sm:grid-cols-2 xl:col-span-2">
          {detailCards.map(card => (
            <div
              key={card.label}
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 backdrop-blur-sm"
            >
              <p className="text-[10px] uppercase tracking-[0.2em] text-white/45">
                {card.label}
              </p>
              <p className="mt-2 font-ticker text-sm font-bold leading-tight text-white md:text-base">
                {card.value}
              </p>
            </div>
          ))}
        </section>
      </div>

    </article>
  );
}
