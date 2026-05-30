import type { MetadataRoute } from "next";

import { isDatabaseConfigured } from "@/lib/is-database-configured";
import { prisma } from "@/lib/prisma";
import { getSiteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/memories`, changeFrequency: "hourly", priority: 0.9 },
    { url: `${base}/memories/about`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/terms`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/privacy`, changeFrequency: "yearly", priority: 0.3 },
  ];

  if (!isDatabaseConfigured()) {
    return staticRoutes;
  }

  try {
    const [memories, profiles] = await Promise.all([
      prisma.memory.findMany({
        orderBy: { createdAt: "desc" },
        take: 500,
        select: { id: true, updatedAt: true },
      }),
      prisma.profile.findMany({
        orderBy: { createdAt: "desc" },
        take: 500,
        select: { handle: true, updatedAt: true },
      }),
    ]);

    const memoryRoutes: MetadataRoute.Sitemap = memories.map(memory => ({
      url: `${base}/memories/${memory.id}`,
      lastModified: memory.updatedAt,
      changeFrequency: "weekly",
      priority: 0.7,
    }));

    const profileRoutes: MetadataRoute.Sitemap = profiles.map(profile => ({
      url: `${base}/profiles/${profile.handle}`,
      lastModified: profile.updatedAt,
      changeFrequency: "weekly",
      priority: 0.5,
    }));

    return [...staticRoutes, ...memoryRoutes, ...profileRoutes];
  } catch {
    return staticRoutes;
  }
}
