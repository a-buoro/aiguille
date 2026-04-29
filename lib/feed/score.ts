import type { Memory, MemoryLike, MemoryView } from "@prisma/client";

import { FEED_WEIGHTS } from "@/lib/feed/config";

export type ScoreInput = {
  memory: Memory & { likes: MemoryLike[]; views: MemoryView[] };
  viewerProfileId: string;
  followingIds: string[];
  followedMatchIds: string[];
  likedByFollowingIds: string[];
};

function temporalDecay(createdAt: Date): number {
  const hoursAgo = Math.max(0, (Date.now() - createdAt.getTime()) / 3_600_000);
  return 1 / Math.log(hoursAgo + 2);
}

function engagementScore(likeCount: number, viewCount: number): number {
  return Math.log(likeCount + 1) * 0.7 + Math.log(viewCount + 1) * 0.3;
}

export function computeFeedScore(input: ScoreInput): number {
  const { memory } = input;
  const isFollow = input.followingIds.includes(memory.profileId);
  const isOwn = memory.profileId === input.viewerProfileId;
  const isEventBoost = memory.matchId ? input.followedMatchIds.includes(memory.matchId) : false;
  const socialBoost = input.likedByFollowingIds.includes(memory.id);
  const weighted =
    (isFollow ? FEED_WEIGHTS.W_FOLLOW : 0) +
    (isOwn ? FEED_WEIGHTS.W_OWN : 0) +
    (isEventBoost ? FEED_WEIGHTS.W_EVENT : 0) +
    engagementScore(memory.likeCount, memory.viewCount) * FEED_WEIGHTS.W_ENGAGEMENT +
    (socialBoost ? FEED_WEIGHTS.W_SOCIAL : 0);

  return weighted * temporalDecay(memory.createdAt);
}

type FeedItem = {
  id: string;
  profileId: string;
  feedScore: number;
  createdAt: Date;
};

export function diversifyFeed<T extends FeedItem>(items: T[], maxConsecutive = 2): T[] {
  if (items.length < 3) return items;
  const result: T[] = [];
  const deferred: T[] = [];

  for (const item of items) {
    const recentByAuthor = result.slice(-maxConsecutive).filter(p => p.profileId === item.profileId).length;
    if (recentByAuthor < maxConsecutive) {
      result.push(item);
    } else {
      deferred.push(item);
    }
  }

  return [...result, ...deferred];
}
