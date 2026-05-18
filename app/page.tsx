import { Suspense } from "react";

import { LandingHero } from "@/components/aiguille/landing-hero";
import { SiteFooter, SiteFooterSkeleton } from "@/components/aiguille/site-footer";
import { getMemoriesLang } from "@/lib/memories/lang";

export const metadata = {
  title: "L'Aiguille — Sporting memories",
  description:
    "The greatest victories, forever. Archive and revisit the matches that stay with you.",
};

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolvedSearchParams = await searchParams;
  const lang = getMemoriesLang(resolvedSearchParams);

  return (
    <main className="flex min-h-screen flex-col bg-[var(--aiguille-green)] text-white">
      <LandingHero lang={lang} />
      <Suspense fallback={<SiteFooterSkeleton />}>
        <SiteFooter />
      </Suspense>
    </main>
  );
}
