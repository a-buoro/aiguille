import Link from "next/link";
import { notFound } from "next/navigation";

import { auth } from "@/auth";
import { LocalSetupHint } from "@/components/aiguille/local-setup-hint";
import { ProfileHeaderCard } from "@/components/aiguille/profile-header-card";
import type { MemoryCardModel } from "@/components/aiguille/memory-types";
import { ProfileTabs } from "@/components/profile/profile-tabs";
import { isDatabaseConfigured } from "@/lib/is-database-configured";
import { getMemoriesLang } from "@/lib/memories/lang";
import { toMemoryCardModel } from "@/lib/memories/presentation";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ handle: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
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

export default async function ProfilePage({ params, searchParams }: Props) {
  const { handle } = await params;
  const resolvedSearchParams = await searchParams;
  const lang = getMemoriesLang(resolvedSearchParams);
  const t = {
    title: lang === "fr" ? "Profil" : "Profile",
    back: lang === "fr" ? "← Souvenirs" : "← All memories",
    empty: lang === "fr" ? "Aucun souvenir pour le moment." : "No memories yet.",
    shared: lang === "fr" ? "Souvenirs partagés" : "Shared memories",
    reposted: lang === "fr" ? "Souvenirs repostés" : "Reposted memories",
    emptyReposts: lang === "fr" ? "Aucun repost pour le moment." : "No reposts yet.",
  };
  const memoriesHref = lang === "fr" ? "/memories?lang=fr" : "/memories";

  if (!isDatabaseConfigured()) {
    return (
      <div className="space-y-6">
        <LocalSetupHint />
        <Link
          href={memoriesHref}
          className="text-xs uppercase tracking-[0.2em] text-white/50 hover:text-white/80"
        >
          {t.back}
        </Link>
      </div>
    );
  }

  const session = await auth();
  const profile = await prisma.profile.findUnique({
    where: { handle },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
        },
      },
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
      reposts: {
        orderBy: { createdAt: "desc" },
        take: 40,
        include: {
          memory: {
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
      },
      followers: {
        select: { id: true },
      },
      following: {
        include: {
          following: {
            select: {
              handle: true,
              displayName: true,
              user: { select: { name: true, email: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!profile) {
    notFound();
  }

  const cards: MemoryCardModel[] = profile.memories.map(m => toMemoryCardModel(m, lang));
  const repostCards: MemoryCardModel[] = profile.reposts.map(item =>
    toMemoryCardModel(item.memory, lang),
  );
  const activeTab =
    resolvedSearchParams.tab === "reposted" ? "reposted" : "shared";
  const profileDisplayName =
    profile.displayName ?? profile.user.name ?? profile.user.email ?? profile.handle;
  const isOwner = session?.user?.id === profile.user.id;
  const viewerProfile =
    session?.user?.id
      ? await prisma.profile.findUnique({
          where: { userId: session.user.id },
          select: { id: true },
        })
      : null;
  const isFollowing = viewerProfile
    ? Boolean(
        await prisma.follow.findUnique({
          where: {
            followerProfileId_followingProfileId: {
              followerProfileId: viewerProfile.id,
              followingProfileId: profile.id,
            },
          },
          select: { id: true },
        }),
      )
    : false;
  const sanitizedImage =
    profile.user.image && /^https?:\/\//i.test(profile.user.image) ? profile.user.image : null;

  if (isOwner && profile.user.image && !sanitizedImage) {
    await prisma.user.update({
      where: { id: profile.user.id },
      data: { image: null },
    });
  }

  return (
    <div className="space-y-8">
      <Link
        href={memoriesHref}
        className="inline-block text-[10px] uppercase tracking-[0.2em] text-white/50 hover:text-white/90"
      >
        {t.back}
      </Link>
      <div className="space-y-2">
        <p className="text-[10px] uppercase tracking-[0.3em] text-white/45">{t.title}</p>
        <ProfileHeaderCard
          isOwner={isOwner}
          displayName={profileDisplayName}
          handle={profile.handle}
          bio={profile.bio}
          image={sanitizedImage}
          favoriteClub={profile.favoriteClub ?? null}
          followerCount={profile.followers.length}
          followingCount={profile.following.length}
          followingUsers={profile.following.map(item => ({
            handle: item.following.handle,
            displayName:
              item.following.displayName ??
              item.following.user.name ??
              item.following.user.email ??
              item.following.handle,
          }))}
          isFollowing={isFollowing}
          canFollow={Boolean(viewerProfile) && !isOwner}
        />
      </div>
      <ProfileTabs
        initialTab={activeTab}
        sharedMemories={cards}
        repostedMemories={repostCards}
        sharedLabel={t.shared}
        repostedLabel={t.reposted}
        sharedEmptyMessage={t.empty}
        repostedEmptyMessage={t.emptyReposts}
      />
    </div>
  );
}
