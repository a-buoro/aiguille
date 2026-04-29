export type MemoriesLang = "en" | "fr";

export function getMemoriesLang(
  params:
    | URLSearchParams
    | Record<string, string | string[] | undefined>
    | { get(name: string): string | null },
): MemoriesLang {
  const raw =
    params instanceof URLSearchParams
      ? params.get("lang")
      : typeof (params as { get?: (name: string) => string | null }).get === "function"
        ? (params as { get(name: string): string | null }).get("lang")
        : Array.isArray((params as Record<string, string | string[] | undefined>).lang)
          ? (params as Record<string, string | string[] | undefined>).lang?.[0] ?? null
          : ((params as Record<string, string | string[] | undefined>).lang ?? null);

  return raw === "fr" ? "fr" : "en";
}

export function memoriesLocale(lang: MemoriesLang) {
  return lang === "fr" ? "fr-FR" : "en-GB";
}
