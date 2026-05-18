import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { LocalSetupHint } from "@/components/aiguille/local-setup-hint";
import { isDatabaseConfigured } from "@/lib/is-database-configured";
import { getMemoriesLang } from "@/lib/memories/lang";

import { NewMemoryForm } from "./new-memory-form";

function resolveSignInBackHref(
  params: Record<string, string | string[] | undefined>,
  lang: ReturnType<typeof getMemoriesLang>,
): string {
  const raw = params.signInBack;
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (
    typeof value === "string" &&
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.includes("\\")
  ) {
    return value;
  }
  return lang === "fr" ? "/memories?lang=fr" : "/memories";
}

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
    const returnTo = resolveSignInBackHref(resolvedSearchParams, lang);
    const next = new URLSearchParams({
      callbackUrl: lang === "fr" ? "/memories/new?lang=fr" : "/memories/new",
      returnTo,
    });
    if (lang === "fr") next.set("lang", "fr");
    redirect(`/memories/sign-in?${next.toString()}`);
  }

  return <NewMemoryForm />;
}
