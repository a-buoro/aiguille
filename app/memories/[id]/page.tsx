import Link from "next/link";
import { notFound } from "next/navigation";

import { auth } from "@/auth";
import { MemoryDetailActions } from "@/components/aiguille/memory-detail-actions";
import { MemoryComments } from "@/components/aiguille/memory-comments";
import { LocalSetupHint } from "@/components/aiguille/local-setup-hint";
import { MemoryMediaCarousel } from "@/components/aiguille/memory-media-carousel";
import { RatingStars } from "@/components/aiguille/rating-stars";
import { findHomeClubStadium } from "@/lib/football/club-stadiums";
import { isDatabaseConfigured } from "@/lib/is-database-configured";
import { getMemoriesLang, memoriesLocale } from "@/lib/memories/lang";
import {
  memoryHeaderMeta,
  memoryHeadline,
  memoryLocationLabel,
  memorySecondaryLine,
} from "@/lib/memories/presentation";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

function profileMonogram(value: string) {
  const cleaned = value.replace(/^@/, "").trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

function formatPublishedAt(value: Date, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
  }).format(value);
}

function AuthorAvatar({
  name,
  imageUrl,
  className,
}: {
  name: string;
  imageUrl: string | null;
  className: string;
}) {
  if (imageUrl) {
    return (
      <span
        className={`inline-flex shrink-0 overflow-hidden rounded-full border border-white/10 bg-white/[0.03] ${className}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={name}
          className="h-full w-full object-cover"
          loading="lazy"
        />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] font-ticker font-bold uppercase tracking-[0.14em] text-white ${className}`}
      aria-hidden
    >
      {profileMonogram(name)}
    </span>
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
      match: true,
    },
  });
  if (!memory) return { title: "Memory" };
  return {
    title:
      memory.category === "GAMEDAY" && memory.match
        ? `${memory.match.team1Name} vs ${memory.match.team2Name}`
        : memory.title ?? memory.locationName ?? memory.subtitle ?? "Memory",
  };
}

export default async function MemoryDetailPage({
  params,
  searchParams,
}: Props & { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const resolvedSearchParams = await searchParams;
  const lang = getMemoriesLang(resolvedSearchParams);
  const locale = memoriesLocale(lang);
  const t = {
    fallbackTitle: lang === "fr" ? "Souvenir" : "Memory",
    back: lang === "fr" ? "Souvenirs" : "Memories",
  };
  if (!isDatabaseConfigured()) {
    return (
      <div className="space-y-6">
        <LocalSetupHint />
        <Link
          href={lang === "fr" ? "/memories?lang=fr" : "/memories"}
          className="text-xs uppercase tracking-[0.2em] text-white/50 hover:text-white/80"
        >
          ← {t.back}
        </Link>
      </div>
    );
  }

  const { id } = await params;
  const session = await auth();
  const viewerProfilePromise = session?.user?.id
    ? prisma.profile.findUnique({
        where: { userId: session.user.id },
        select: { id: true },
      })
    : Promise.resolve(null);
  const memoryPromise = prisma.memory.findUnique({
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
              id: true,
              handle: true,
              displayName: true,
              user: {
                select: {
                  image: true,
                },
              },
            },
          },
          comments: {
            orderBy: { createdAt: "asc" },
            take: 100,
            select: {
              id: true,
              body: true,
              likeCount: true,
              createdAt: true,
              likes: {
                select: {
                  profileId: true,
                },
              },
              profile: {
                select: {
                  handle: true,
                  displayName: true,
                  user: { select: { image: true } },
                },
              },
            },
          },
        },
      });
  const [memory, viewerProfile] = await Promise.all([memoryPromise, viewerProfilePromise]);

  if (!memory) notFound();

  const authorName = memory.profile.displayName ?? `@${memory.profile.handle}`;
  const authorHandle = `@${memory.profile.handle}`;
  const authorHref =
    lang === "fr"
      ? `/profiles/${memory.profile.handle}?lang=fr`
      : `/profiles/${memory.profile.handle}`;
  const authorImage = memory.profile.user.image ?? null;
  const headline = memoryHeadline(memory, lang);
  const headerMeta = memoryHeaderMeta(memory, lang);
  const secondaryLine = memorySecondaryLine(memory, lang);
  const locationLine = memoryLocationLabel(memory);
  const stadiumLine =
    memory.category === "GAMEDAY" && memory.match
      ? memory.match.venue?.trim() ??
        findHomeClubStadium({
          competition: memory.match.competition,
          teamName: memory.match.team1Name,
        })
      : null;
  const publishedAtLabel = formatPublishedAt(memory.createdAt, locale);
  const shareTitle = headline;
  const canEdit = viewerProfile?.id === memory.profile.id;
  const viewerLike = viewerProfile
    ? await prisma.memoryLike.findUnique({
        where: {
          profileId_memoryId: {
            profileId: viewerProfile.id,
            memoryId: memory.id,
          },
        },
        select: { id: true },
      })
    : null;
  const viewerRepost = viewerProfile
    ? await prisma.memoryRepost.findUnique({
        where: {
          profileId_memoryId: {
            profileId: viewerProfile.id,
            memoryId: memory.id,
          },
        },
        select: { id: true },
      })
    : null;
  const headlineContent =
    memory.category === "GAMEDAY" && memory.match && memory.match.score1 != null && memory.match.score2 != null ? (
      <>
        {memory.match.team1Name} <span className="tabular-nums">{memory.match.score1}</span>
        <span className="mx-[0.18em] align-[0.05em] text-[0.68em] text-white/80">–</span>
        <span className="tabular-nums">{memory.match.score2}</span> {memory.match.team2Name}
      </>
    ) : (
      headline
    );

  return (
    <article className="max-w-5xl space-y-6 text-sm md:space-y-8">
      <header className="space-y-3 md:space-y-4">
        <div>
          <Link
            href={lang === "fr" ? "/memories?lang=fr" : "/memories"}
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.2em] text-white/68 transition-colors hover:border-white/14 hover:bg-white/[0.04] hover:text-white"
          >
            <span aria-hidden>←</span>
            <span>{t.back}</span>
          </Link>
        </div>
        {headerMeta ? (
          <p className="text-[10px] uppercase tracking-[0.25em] text-white/45">
            {headerMeta}
          </p>
        ) : null}
        <h1 className="break-words font-ticker text-[clamp(1.85rem,10vw,3.65rem)] font-bold leading-[0.95] tracking-tight text-white">
          {headlineContent}
        </h1>
        {stadiumLine ? (
          <p className="text-[10px] uppercase tracking-[0.25em] text-white/45">
            {stadiumLine}
          </p>
        ) : null}
        {secondaryLine ? (
          <p className="max-w-2xl text-sm leading-relaxed text-white/60">
            {secondaryLine}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={authorHref}
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-sm text-white/78 transition-colors hover:border-white/14 hover:bg-white/[0.04] hover:text-white"
          >
            <AuthorAvatar
              name={authorName}
              imageUrl={authorImage}
              className="h-8 w-8 text-[10px]"
            />
            <span>{authorHandle}</span>
          </Link>
          <RatingStars rating={memory.rating} size="compact" />
        </div>
      </header>

      {memory.media.length > 0 ? <MemoryMediaCarousel media={memory.media} /> : null}

      <section
        id="memory-description"
        className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 backdrop-blur-md md:rounded-[30px] md:p-6"
      >
        <MemoryDetailActions
          memoryId={memory.id}
          shareTitle={shareTitle}
          commentHref="#memory-comments"
          authorHandle={authorHandle}
          canEdit={canEdit}
          description={memory.description}
          media={memory.media}
          initialLiked={Boolean(viewerLike)}
          initialLikeCount={memory.likeCount}
          initialReposted={Boolean(viewerRepost)}
        />
        <div className="mt-5 h-px bg-white/10" />
        <div className="mt-5 flex items-start gap-3 md:gap-4">
          <Link href={authorHref} className="shrink-0 transition-opacity hover:opacity-90">
            <AuthorAvatar
              name={authorName}
              imageUrl={authorImage}
              className="h-11 w-11 text-sm"
            />
          </Link>
          <div className="min-w-0 flex-1 pt-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <Link
                href={authorHref}
                className="inline-flex items-center text-sm font-semibold leading-none text-white transition-colors hover:text-white/75"
              >
                {authorHandle}
              </Link>
              <span className="text-xs uppercase tracking-[0.16em] text-white/42">
                {publishedAtLabel}
              </span>
            </div>
            {locationLine && !secondaryLine ? (
              <span className="text-sm text-white/48">{locationLine}</span>
            ) : null}
            <p className="mt-2 whitespace-pre-wrap text-[0.95rem] leading-relaxed text-white/85 [overflow-wrap:anywhere] md:text-[1.02rem]">
              {memory.description}
            </p>
          </div>
        </div>
      </section>
      <MemoryComments
        memoryId={memory.id}
        initialComments={memory.comments.map(comment => ({
          id: comment.id,
          body: comment.body,
          likeCount: comment.likeCount,
          likedByViewer: viewerProfile
            ? comment.likes.some(like => like.profileId === viewerProfile.id)
            : false,
          createdAt: comment.createdAt.toISOString(),
          author: {
            handle: comment.profile.handle,
            displayName: comment.profile.displayName ?? `@${comment.profile.handle}`,
            image: comment.profile.user.image,
          },
        }))}
      />
    </article>
  );
}
