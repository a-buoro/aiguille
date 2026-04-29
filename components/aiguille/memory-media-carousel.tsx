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
      <div className="relative overflow-hidden rounded-[30px] border border-white/10 bg-black/20 shadow-[0_24px_60px_-28px_rgba(0,0,0,0.55)]">
        <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-white/[0.04]" />
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#122018] md:aspect-[16/9]">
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
            className="h-full w-full object-cover"
            loading="lazy"
          />
        </div>

        {hasMultiple ? (
          <p className="absolute right-4 top-4 rounded-full border border-white/10 bg-black/30 px-3 py-1 text-[11px] font-medium text-white/75 backdrop-blur-md">
            {activeIndex + 1} / {slides.length}
          </p>
        ) : null}

        {hasMultiple ? (
          <>
            <button
              type="button"
              onClick={() => goTo(activeIndex - 1)}
              className="absolute left-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-black/30 text-white/80 backdrop-blur-md transition-colors hover:border-white/14 hover:bg-black/45 hover:text-white"
              aria-label="Previous image"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => goTo(activeIndex + 1)}
              className="absolute right-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-black/30 text-white/80 backdrop-blur-md transition-colors hover:border-white/14 hover:bg-black/45 hover:text-white"
              aria-label="Next image"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        ) : null}
      </div>

      {hasMultiple ? (
        <div className="grid grid-cols-4 gap-3">
          {slides.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => goTo(index)}
              className={cn(
                "group relative overflow-hidden rounded-2xl border border-white/10 bg-black/20 transition-all hover:border-white/14",
                activeIndex === index && "border-white/35 shadow-lg shadow-black/20",
              )}
              aria-label={`Show image ${index + 1}`}
              aria-pressed={activeIndex === index}
            >
              <div className="aspect-[4/3]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={slide.thumbUrl ?? slide.smallUrl ?? slide.displayUrl ?? undefined}
                  alt=""
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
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
