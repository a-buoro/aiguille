import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { LocalSetupHint } from "@/components/aiguille/local-setup-hint";
import { isDatabaseConfigured } from "@/lib/is-database-configured";
import { getMemoriesLang } from "@/lib/memories/lang";

import { NewMemoryForm } from "./new-memory-form";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "New memory",
  description: "Log a memory from a match on L'Aiguille",
};

export default async function NewMemoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolvedSearchParams = await searchParams;
  const lang = getMemoriesLang(resolvedSearchParams);
  const t = {
    create: lang === "fr" ? "Créer" : "Create",
    title: lang === "fr" ? "Nouveau souvenir" : "New memory",
  };
  if (!isDatabaseConfigured()) {
    return (
      <div className="space-y-6 text-sm max-w-xl">
        <header className="space-y-2">
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/45">
            {t.create}
          </p>
          <h1 className="font-ticker text-[1.65rem] font-bold leading-[0.95] tracking-tight text-white md:text-[2rem]">
            {t.title}
          </h1>
        </header>
        <LocalSetupHint />
      </div>
    );
  }

  const session = await auth();
  if (!session?.user?.id) {
    const next = new URLSearchParams(
      lang === "fr"
        ? {
            lang: "fr",
            callbackUrl: "/memories/new?lang=fr",
            returnTo: "/memories/new?lang=fr",
          }
        : {
            callbackUrl: "/memories/new",
            returnTo: "/memories/new",
          },
    );
    redirect(
      `/memories/sign-in?${next.toString()}`,
    );
  }

  return <NewMemoryForm />;
}
