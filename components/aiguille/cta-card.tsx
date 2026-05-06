"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { cn } from "@/lib/utils";

export function CtaMemoryCard({ className }: { className?: string }) {
  const searchParams = useSearchParams();
  const lang = searchParams.get("lang") === "fr" ? "fr" : "en";
  const href = lang === "fr" ? "/memories/new?lang=fr" : "/memories/new";
  const t = {
    title: lang === "fr" ? "Partager un souvenir" : "Share a memory",
    body:
      lang === "fr"
        ? "Ajoute un match, une photo, une ligne sur la journée."
        : "Add a match, a photo, one line about the day.",
    cta: lang === "fr" ? "Nouveau →" : "New →",
  };

  return (
    <Link
      href={href}
      className={cn(
        "aiguille-fade-up group relative flex min-h-[8.5rem] flex-col justify-center gap-2 overflow-hidden rounded-2xl bg-[var(--aiguille-cream)] px-4 py-4 outline outline-1 outline-black/[0.06] transition-[outline-color,transform] duration-300 hover:outline-black/12 sm:min-h-0 md:rounded-2xl md:px-4 md:py-3.5",
        className,
      )}
    >
      <p className="font-ticker text-[1.35rem] font-bold leading-[0.95] tracking-tight text-[var(--aiguille-green)] sm:text-lg md:text-xl">
        {t.title}
      </p>
      <p className="font-sans text-xs leading-snug text-black/45 line-clamp-2 sm:text-[11px]">
        {t.body}
      </p>
      <span className="font-ticker text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--aiguille-green)]/80 transition-transform duration-200 group-hover:translate-x-0.5 sm:text-[9px]">
        {t.cta}
      </span>
    </Link>
  );
}
