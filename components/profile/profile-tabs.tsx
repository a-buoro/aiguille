"use client";

import { ImageIcon, Repeat2Icon } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

import { MemoriesGrid, type ProfileMemoryItem } from "./memories-grid";

export function ProfileTabs({
  sharedMemories,
  repostedMemories,
  sharedLabel,
  repostedLabel,
  sharedEmptyMessage,
  repostedEmptyMessage,
  initialTab = "shared",
  className,
}: {
  sharedMemories: ProfileMemoryItem[];
  repostedMemories: ProfileMemoryItem[];
  sharedLabel: string;
  repostedLabel: string;
  sharedEmptyMessage: string;
  repostedEmptyMessage: string;
  initialTab?: "shared" | "reposted";
  className?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  return (
    <Tabs
      className={className}
      defaultValue={initialTab}
      onValueChange={value => {
        if (value !== "shared" && value !== "reposted") return;
        const params = new URLSearchParams(searchParams.toString());
        params.set("tab", value);
        router.replace(`?${params.toString()}`, { scroll: false });
      }}
    >
      <TabsList variant="line" className="w-full justify-start overflow-x-auto">
        <TabsTrigger value="shared" className="min-h-11 shrink-0 pb-2.5 pt-0">
          <ImageIcon className="h-4 w-4" aria-hidden />
          <span className="text-[10px] uppercase tracking-[0.14em] sm:tracking-[0.18em]">{sharedLabel}</span>
          <span
            className={cn(
              "inline-flex min-w-[20px] items-center justify-center rounded-full bg-white/10 px-2 py-0.5 text-xs text-white/75",
              sharedMemories.length === 0 && "opacity-50",
            )}
          >
            {sharedMemories.length}
          </span>
        </TabsTrigger>
        <TabsTrigger value="reposted" className="min-h-11 shrink-0 pb-2.5 pt-0">
          <Repeat2Icon className="h-4 w-4" aria-hidden />
          <span className="text-[10px] uppercase tracking-[0.14em] sm:tracking-[0.18em]">{repostedLabel}</span>
          <span
            className={cn(
              "inline-flex min-w-[20px] items-center justify-center rounded-full bg-white/10 px-2 py-0.5 text-xs text-white/75",
              repostedMemories.length === 0 && "opacity-50",
            )}
          >
            {repostedMemories.length}
          </span>
        </TabsTrigger>
      </TabsList>

      <TabsContent value="shared">
        <MemoriesGrid memories={sharedMemories} emptyMessage={sharedEmptyMessage} />
      </TabsContent>

      <TabsContent value="reposted">
        <MemoriesGrid memories={repostedMemories} emptyMessage={repostedEmptyMessage} />
      </TabsContent>
    </Tabs>
  );
}
