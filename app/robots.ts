import type { MetadataRoute } from "next";

import { getSiteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  const base = getSiteUrl();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/admin", "/memories/new", "/memories/sign-in"],
    },
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
