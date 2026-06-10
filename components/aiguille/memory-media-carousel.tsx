"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";

import { cn } from "@/lib/utils";

type MediaItem = {
  id: string;
  url: string | null;
  thumbUrl: string | null;
  smallUrl: string | null;
  mediumUrl: string | null;
  caption: string | null;
};

type Props = {
  media: MediaItem[];
};

export function MemoryMediaCarousel({ media }: Props) {
  const slides = useMemo(
    () =>
      media
        .map(item => ({
          ...item,
          displayUrl: item.mediumUrl ?? item.url ?? item.smallUrl,
        }))
        .filter(item => item.displayUrl),
    [media],
  );
  const [activeIndex, setActiveIndex] = useState(0);

  if (slides.length === 0) return null;

  const active = slides[activeIndex] ?? slides[0];
  const hasMultiple = slides.length > 1;

  function goTo(index: number) {
    setActiveIndex((index + slides.length) % slides.length);
  }

  return (
    <section className="space-y-4">
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-black/20 shadow-[0_24px_60px_-28px_rgba(0,0,0,0.55)] md:rounded-[30px]">
        <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-white/[0.04]" />
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#0c1610] sm:aspect-[16/10] md:aspect-[16/9]">
          {/* Blurred background fill so letterboxed images don't show raw black */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={`bg-${active.id}`}
            src={active.displayUrl ?? undefined}
            alt=""
            aria-hidden
            className="absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-xl"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={active.id}
            src={active.displayUrl ?? undefined}
            srcSet={[
              active.smallUrl ? `${active.smallUrl} 600w` : null,
              active.mediumUrl ? `${active.mediumUrl} 1200w` : null,
            ]
              .filter(Boolean)
              .join(", ") || undefined}
            sizes="(max-width: 768px) 100vw, 50vw"
            alt={active.caption || `Memory photo ${activeIndex + 1}`}
            className="relative h-full w-full object-contain"
            loading="lazy"
          />
        </div>

        {hasMultiple ? (
          <p className="absolute right-3 top-3 rounded-full border border-white/10 bg-black/30 px-3 py-1 text-[11px] font-medium text-white/75 backdrop-blur-md md:right-4 md:top-4">
            {activeIndex + 1} / {slides.length}
          </p>
        ) : null}

        {hasMultiple ? (
          <>
            <button
              type="button"
              onClick={() => goTo(activeIndex - 1)}
              className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-black/30 text-white/80 backdrop-blur-md transition-colors hover:border-white/14 hover:bg-black/45 hover:text-white md:left-4 md:h-10 md:w-10"
              aria-label="Previous image"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => goTo(activeIndex + 1)}
              className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-black/30 text-white/80 backdrop-blur-md transition-colors hover:border-white/14 hover:bg-black/45 hover:text-white md:right-4 md:h-10 md:w-10"
              aria-label="Next image"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        ) : null}
      </div>

      {hasMultiple ? (
        <div className="flex gap-2.5 overflow-x-auto pb-1 sm:grid sm:grid-cols-4 sm:gap-3 sm:overflow-visible sm:pb-0">
          {slides.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => goTo(index)}
              className={cn(
                "group relative w-[5.75rem] shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-black/20 transition-all hover:border-white/14 sm:w-auto",
                activeIndex === index && "border-white/35 shadow-lg shadow-black/20",
              )}
              aria-label={`Show image ${index + 1}`}
              aria-pressed={activeIndex === index}
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-[#0c1610]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={slide.thumbUrl ?? slide.smallUrl ?? slide.displayUrl ?? undefined}
                  alt=""
                  aria-hidden
                  className="absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-lg"
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={slide.thumbUrl ?? slide.smallUrl ?? slide.displayUrl ?? undefined}
                  alt=""
                  className="relative h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                  loading="lazy"
                />
              </div>
              <span
                className={cn(
                  "pointer-events-none absolute inset-0 ring-1 ring-inset ring-transparent transition-colors",
                  activeIndex === index && "ring-white/40",
                )}
                aria-hidden
              />
            </button>
          ))}
        </div>
      ) : null}
    </section>
  );
}
