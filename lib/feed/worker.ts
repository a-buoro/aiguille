import { FEED_CANDIDATE_LIMIT } from "@/lib/feed/config";
import { computeFeedScore } from "@/lib/feed/score";
import { prisma } from "@/lib/prisma";

function subDays(value: Date, days: number) {
  return new Date(value.getTime() - days * 24 * 60 * 60 * 1000);
}

export async function refreshFeedScores(userId: string): Promise<void> {
  const viewerProfile = await prisma.profile.findUnique({
    where: { userId },
    select: {
      id: true,
      following: { select: { followingProfileId: true } },
      followedMatches: { select: { matchId: true } },
    },
  });
  if (!viewerProfile) return;

  const followingIds = viewerProfile.following.map(item => item.followingProfileId);
  const followedMatchIds = viewerProfile.followedMatches.map(item => item.matchId);

  const likedByFollowing = followingIds.length
    ? await prisma.memoryLike.findMany({
        where: { profileId: { in: followingIds } },
        select: { memoryId: true },
      })
    : [];
  const likedByFollowingIds = [...new Set(likedByFollowing.map(item => item.memoryId))];

  const now = new Date();
  const thirtyDaysAgo = subDays(now, 30);
  const fourteenDaysAgo = subDays(now, 14);

  const candidates = await prisma.memory.findMany({
    where: {
      OR: [
        { profileId: { in: followingIds }, createdAt: { gte: thirtyDaysAgo } },
        { profileId: viewerProfile.id },
        { matchId: { in: followedMatchIds }, createdAt: { gte: fourteenDaysAgo } },
      ],
    },
    include: {
      likes: true,
      views: true,
    },
    take: FEED_CANDIDATE_LIMIT,
    orderBy: [{ createdAt: "desc" }],
  });

  if (!candidates.length) return;

  const updates = candidates.map(memory => {
    const score = computeFeedScore({
      memory,
      viewerProfileId: viewerProfile.id,
      followingIds,
      followedMatchIds,
      likedByFollowingIds,
    });
    return prisma.memory.update({
      where: { id: memory.id },
      data: { feedScore: score },
      select: { id: true },
    });
  });

  await prisma.$transaction(updates);
}
