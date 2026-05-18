"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

const INTERVAL_MS = 10_000;

/**
 * Auto-rotating background-image carousel used inside MemoryCard.
 * Crossfades between images every 10 s; pauses while the card is
 * off-screen (IntersectionObserver) so we don't waste cycles.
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
  const containerRef = useRef<HTMLDivElement>(null);

  const advance = useCallback(() => {
    if (slides.length <= 1) return;
    setActive(prev => (prev + 1) % slides.length);
  }, [slides.length]);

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

  return (
    <div ref={containerRef} className={cn("absolute inset-0", className)}>
      {(isEnhanced ? slides : slides.slice(active, active + 1)).map((slide, index) => {
        const slideIndex = isEnhanced ? index : active;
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
          className={cn(
            "absolute inset-0 size-full object-cover transition-opacity duration-1000 ease-in-out",
            slideIndex === active ? "opacity-100" : "opacity-0",
          )}
        />
        );
      })}
    </div>
  );
}
