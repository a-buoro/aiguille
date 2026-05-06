import { ImageOff } from "lucide-react";

import { MemoryCard } from "@/components/aiguille/memory-card";
import type { MemoryCardModel } from "@/components/aiguille/memory-types";

export type ProfileMemoryItem = MemoryCardModel & {
  status?: "READY" | "PROCESSING" | "ERROR";
};

export function MemoriesGrid({
  memories,
  emptyMessage,
}: {
  memories: ProfileMemoryItem[];
  emptyMessage: string;
}) {
  if (memories.length === 0) {
    return (
    <div className="flex min-h-[180px] flex-col items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.02] px-4 text-center">
        <ImageOff className="h-5 w-5 text-white/40" aria-hidden />
        <p className="text-sm text-white/50">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3 md:grid-cols-4">
      {memories.map(memory => {
        if (memory.status === "PROCESSING") {
          return (
            <div
              key={memory.id}
              className="aspect-[3/4] animate-pulse rounded-2xl border border-white/10 bg-white/[0.06]"
            />
          );
        }

        return (
          <MemoryCard
            key={memory.id}
            memory={memory}
            imageSizes="(max-width: 640px) 100vw, (max-width: 768px) 33vw, 25vw"
          />
        );
      })}
    </div>
  );
}
