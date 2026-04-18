import { Star } from "lucide-react";

import { cn } from "@/lib/utils";

type Props = {
  rating: number;
  className?: string;
  starClassName?: string;
};

function fillWidthPercent(rating: number, index: number) {
  const relative = Math.max(0, Math.min(1, rating - index));
  return `${relative * 100}%`;
}

export function RatingStars({ rating, className, starClassName }: Props) {
  const clamped = Math.max(0, Math.min(5, rating));

  return (
    <div
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full border border-white/10 bg-white/[0.03] px-1.5 py-1",
        className,
      )}
      aria-label={`Rated ${clamped} out of 5`}
    >
      {Array.from({ length: 5 }, (_, index) => (
        <span
          key={index}
          className="relative flex h-8 w-8 items-center justify-center rounded-full"
        >
          <Star
            className={cn(
              "h-4.5 w-4.5 text-white/18",
              starClassName,
            )}
            aria-hidden
          />
          <span
            className="pointer-events-none absolute inset-y-0 left-0 overflow-hidden"
            style={{ width: fillWidthPercent(clamped, index) }}
          >
            <span className="flex h-full w-8 items-center justify-center rounded-full">
              <Star
                className={cn(
                  "h-4.5 w-4.5 fill-current text-white",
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
