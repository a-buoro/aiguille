import Link from "next/link";
import { notFound } from "next/navigation";

import { LocalSetupHint } from "@/components/aiguille/local-setup-hint";
import { MemoryMasonry } from "@/components/aiguille/memory-masonry";
import type { MemoryCardModel } from "@/components/aiguille/memory-types";
import { isDatabaseConfigured } from "@/lib/is-database-configured";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ handle: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { handle } = await params;
  if (!isDatabaseConfigured()) {
    return { title: "Profile" };
  }
  const profile = await prisma.profile.findUnique({
    where: { handle },
    select: { displayName: true, handle: true },
  });
  if (!profile) {
    return { title: "Profile" };
  }
  return {
    title: profile.displayName
      ? `${profile.displayName} (@${profile.handle})`
      : `@${profile.handle}`,
  };
}

export default async function ProfilePage({ params }: Props) {
  const { handle } = await params;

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

  const profile = await prisma.profile.findUnique({
    where: { handle },
    include: {
      memories: {
        orderBy: { createdAt: "desc" },
        take: 40,
        include: {
          match: true,
          profile: { select: { handle: true } },
          media: {
            where: { status: "READY" },
            orderBy: { sortOrder: "asc" },
            take: 4,
            select: {
              id: true,
              url: true,
              thumbUrl: true,
              smallUrl: true,
              mediumUrl: true,
              caption: true,
            },
          },
        },
      },
    },
  });

  if (!profile) {
    notFound();
  }

  const cards: MemoryCardModel[] = profile.memories.map(m => ({
    id: m.id,
    description: m.description,
    rating: m.rating,
    profileHandle: m.profile.handle,
    media: m.media,
    match: {
      team1Name: m.match.team1Name,
      team2Name: m.match.team2Name,
      score1: m.match.score1,
      score2: m.match.score2,
      playAt: m.match.playAt,
    },
  }));

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <p className="text-[10px] uppercase tracking-[0.3em] text-white/45">Profile</p>
        <h1 className="font-display text-3xl md:text-4xl text-white">
          {profile.displayName ?? profile.handle}
        </h1>
        <p className="text-sm text-white/50 font-sans">@{profile.handle}</p>
        {profile.bio ? (
          <p className="text-sm text-white/80 max-w-xl leading-relaxed whitespace-pre-wrap">
            {profile.bio}
          </p>
        ) : null}
        <Link
          href="/memories"
          className="inline-block text-[10px] uppercase tracking-[0.2em] text-white/50 hover:text-white/90 mt-2"
        >
          ← All memories
        </Link>
      </header>
      {cards.length > 0 ? (
        <MemoryMasonry memories={cards} showCta={false} />
      ) : (
        <p className="text-sm text-white/45">No memories yet.</p>
      )}
    </div>
  );
}
