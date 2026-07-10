"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

const INTERVAL_MS = 10_000;

/**
 * Auto-rotating background-image carousel used inside MemoryCard.
 * Crossfades between images every 10 s; pauses while the card is
 * off-screen (IntersectionObserver) so we don't waste cycles.
 * Manual prev/next controls appear on hover/focus for multi-photo cards.
 */
export function CardImageCarousel({
  slides,
  className,
}: {
  slides: Array<{
    id: string;
    src: string;
    srcSet?: string;
    sizes?: string;
    alt?: string;
  }>;
  className?: string;
}) {
  const [active, setActive] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [isEnhanced, setIsEnhanced] = useState(false);
  const [erroredIds, setErroredIds] = useState<Set<string>>(() => new Set());
  const containerRef = useRef<HTMLDivElement>(null);

  const markErrored = useCallback(
    (id: string) => {
      setErroredIds(prev => (prev.has(id) ? prev : new Set(prev).add(id)));
      // If the currently displayed slide is the one that just failed, hop to
      // the next one so the card isn't left showing a blank frame.
      setActive(prev => {
        if (slides[prev]?.id !== id || slides.length <= 1) return prev;
        for (let offset = 1; offset < slides.length; offset += 1) {
          const candidate = (prev + offset) % slides.length;
          if (slides[candidate].id !== id) return candidate;
        }
        return prev;
      });
    },
    [slides],
  );

  const advance = useCallback(() => {
    if (slides.length <= 1) return;
    setActive(prev => (prev + 1) % slides.length);
  }, [slides.length]);

  const goTo = useCallback(
    (event: React.MouseEvent, index: number) => {
      event.preventDefault();
      event.stopPropagation();
      setIsEnhanced(true);
      setActive(((index % slides.length) + slides.length) % slides.length);
    },
    [slides.length],
  );

  const goPrev = useCallback((event: React.MouseEvent) => goTo(event, active - 1), [active, goTo]);
  const goNext = useCallback((event: React.MouseEvent) => goTo(event, active + 1), [active, goTo]);

  // Pause rotation when card scrolls out of view
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
        if (entry.isIntersecting) setIsEnhanced(true);
      },
      { threshold: 0.1 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Auto-advance timer
  useEffect(() => {
    if (slides.length <= 1 || !isEnhanced) return;
    const id = setInterval(() => {
      if (isVisible) advance();
    }, INTERVAL_MS);
    return () => clearInterval(id);
  }, [advance, isEnhanced, isVisible, slides.length]);

  if (slides.length === 0) return null;

  const allErrored = slides.every(slide => erroredIds.has(slide.id));

  return (
    // Note: no transform/opacity classes here — this wrapper must never create
    // its own stacking context, or the arrow buttons' z-index would get
    // trapped inside it and the full-card link (a later sibling) would cover
    // them as soon as the container is transformed (e.g. on hover).
    <div ref={containerRef} className="absolute inset-0">
      {allErrored ? (
        // A photo that fails to load (transient CDN/network issue) must
        // never leave the card looking blank/broken — fall back to the
        // brand gradient so the card stays visually intact.
        <div className="absolute inset-0 bg-gradient-to-br from-[#2d4a38] via-[#1b3022] to-[#12201a]" aria-hidden />
      ) : (
        (isEnhanced ? slides : slides.slice(active, active + 1)).map((slide, index) => {
          const slideIndex = isEnhanced ? index : active;
          if (erroredIds.has(slide.id)) return null;
          return (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={slide.id}
              src={slide.src}
              srcSet={slide.srcSet}
              sizes={slide.sizes}
              alt={slide.alt ?? ""}
              loading={slideIndex === 0 ? "eager" : "lazy"}
              decoding="async"
              onError={() => markErrored(slide.id)}
              className={cn(
                "absolute inset-0 size-full object-cover transition-opacity duration-1000 ease-in-out",
                slideIndex === active ? "opacity-100" : "opacity-0",
                className,
              )}
            />
          );
        })
      )}

      {slides.length > 1 ? (
        <>
          <button
            type="button"
            onClick={goPrev}
            className="absolute left-2 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white opacity-0 backdrop-blur-sm transition-opacity duration-200 hover:bg-black/65 focus-visible:opacity-100 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100"
            aria-label="Previous photo"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </button>
          <button
            type="button"
            onClick={goNext}
            className="absolute right-2 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white opacity-0 backdrop-blur-sm transition-opacity duration-200 hover:bg-black/65 focus-visible:opacity-100 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100"
            aria-label="Next photo"
          >
            <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
          {/* Hidden while the caption/actions overlay is revealed to avoid overlap */}
          <div
            className="absolute bottom-2.5 left-1/2 z-10 flex -translate-x-1/2 gap-1.5 opacity-100 transition-opacity duration-200 group-hover:pointer-events-none group-hover:opacity-0 group-focus-within:pointer-events-none group-focus-within:opacity-0 [@media(hover:none)]:pointer-events-none [@media(hover:none)]:opacity-0"
            aria-hidden
          >
            {slides.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                onClick={event => goTo(event, index)}
                className="p-1"
                aria-label={`Go to photo ${index + 1}`}
              >
                <span
                  className={cn(
                    "block h-1.5 rounded-full bg-white/40 transition-[width,background-color] duration-200",
                    index === active ? "w-3 bg-white/85" : "w-1.5",
                  )}
                />
              </button>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
