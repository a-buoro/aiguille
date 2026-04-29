import { Star } from "lucide-react";

import { cn } from "@/lib/utils";

type Props = {
  rating: number;
  className?: string;
  starClassName?: string;
  size?: "default" | "compact";
};

function fillWidthPercent(rating: number, index: number) {
  const relative = Math.max(0, Math.min(1, rating - index));
  return `${relative * 100}%`;
}

export function RatingStars({
  rating,
  className,
  starClassName,
  size = "default",
}: Props) {
  const clamped = Math.max(0, Math.min(5, rating));
  const isCompact = size === "compact";
  const shellClassName = isCompact ? "gap-0 px-1 py-0.5" : "gap-0.5 px-1.5 py-1";
  const slotClassName = isCompact ? "h-6 w-6" : "h-8 w-8";
  const iconClassName = isCompact ? "h-3.5 w-3.5" : "h-4.5 w-4.5";

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full border border-white/10 bg-white/[0.03]",
        shellClassName,
        className,
      )}
      aria-label={`Rated ${clamped} out of 5`}
    >
      {Array.from({ length: 5 }, (_, index) => (
        <span
          key={index}
          className={cn(
            "relative flex items-center justify-center rounded-full",
            slotClassName,
          )}
        >
          <Star
            className={cn(
              "text-white/18",
              iconClassName,
              starClassName,
            )}
            aria-hidden
          />
          <span
            className="pointer-events-none absolute inset-y-0 left-0 overflow-hidden"
            style={{ width: fillWidthPercent(clamped, index) }}
          >
            <span
              className={cn(
                "flex h-full items-center justify-center rounded-full",
                slotClassName,
              )}
            >
              <Star
                className={cn(
                  "fill-current text-white",
                  iconClassName,
                  starClassName,
                )}
                aria-hidden
              />
            </span>
          </span>
        </span>
      ))}
    </div>
  );
}
