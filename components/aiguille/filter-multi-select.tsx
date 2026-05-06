"use client";

import { useMemo, useState } from "react";

import { cn } from "@/lib/utils";

type Props = {
  items: readonly string[];
  selected: string[];
  onChange: (next: string[]) => void;
  allLabel: string;
  searchPlaceholder: string;
  emptyText: string;
  sectionLabel?: string;
};

const inputCls =
  "w-full rounded-lg border border-white/[0.08] bg-white/[0.04] px-3 py-2.5 text-[13px] leading-snug text-white placeholder:text-white/30 backdrop-blur-sm transition-colors focus:border-white/15 focus:outline-none focus:ring-0 md:px-2.5 md:py-2";

/**
 * Multi-select list with compact checks; "All" selects every `items` entry or clears all.
 */
export function FilterMultiSelect({
  items,
  selected,
  onChange,
  allLabel,
  searchPlaceholder,
  emptyText,
  sectionLabel,
}: Props) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [...items];
    return items.filter(i => i.toLowerCase().includes(q));
  }, [items, query]);

  const allSelected =
    items.length > 0 && items.every(i => selected.includes(i));

  const toggle = (value: string) => {
    if (selected.includes(value)) onChange(selected.filter(x => x !== value));
    else onChange([...selected, value]);
  };

  const onAllClick = () => {
    if (allSelected) onChange([]);
    else onChange([...items]);
  };

  return (
    <div className="w-full min-w-0 space-y-2">
      {sectionLabel ? (
        <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-white/38">
          {sectionLabel}
        </p>
      ) : null}
      <input
        type="search"
        value={query}
        onChange={e => setQuery(e.target.value)}
        placeholder={searchPlaceholder}
        className={inputCls}
        autoComplete="off"
      />
      <div className="overflow-hidden rounded-lg border border-white/[0.06] bg-gradient-to-b from-white/[0.05] to-transparent">
        <button
          type="button"
          onClick={onAllClick}
          disabled={items.length === 0}
          className="flex min-h-11 w-full min-w-0 items-center justify-between gap-2 border-b border-white/[0.04] px-3 py-2 text-left text-[13px] text-white/85 transition-colors hover:bg-white/[0.04] active:bg-white/[0.06] disabled:pointer-events-none disabled:opacity-40 md:min-h-0 md:px-2.5"
        >
          <span className="min-w-0 flex-1 whitespace-normal break-words leading-snug">{allLabel}</span>
          <RowCheck checked={allSelected} />
        </button>
        <div className="max-h-[min(42vh,220px)] overflow-y-auto overscroll-contain md:max-h-[min(55vh,260px)]">
          {filtered.map(item => {
            const on = selected.includes(item);
            return (
              <button
                key={item}
                type="button"
                onClick={() => toggle(item)}
                className="flex min-h-11 w-full min-w-0 items-center justify-between gap-2 border-b border-white/[0.04] px-3 py-2 text-left text-[13px] text-white/82 transition-colors last:border-b-0 hover:bg-white/[0.03] active:bg-white/[0.05] md:min-h-0 md:px-2.5"
              >
                <span className="min-w-0 flex-1 whitespace-normal break-words leading-snug">{item}</span>
                <RowCheck checked={on} />
              </button>
            );
          })}
        </div>
      </div>
      {filtered.length === 0 && query.trim() ? (
        <p className="px-0.5 text-[12px] leading-snug text-white/35">{emptyText}</p>
      ) : null}
    </div>
  );
}

function RowCheck({ checked }: { checked: boolean }) {
  return (
    <span
      className={cn(
        "flex size-[15px] shrink-0 items-center justify-center rounded-full border transition-colors",
        checked
          ? "border-white/35 bg-white/[0.12]"
          : "border-white/[0.14] bg-transparent",
      )}
      aria-hidden
    >
      {checked ? (
        <svg className="size-2.5 text-white/90" viewBox="0 0 12 12" fill="none" aria-hidden>
          <path
            d="M2.5 6l2.5 2.5L9.5 3.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ) : null}
    </span>
  );
}
