"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";

import { cn } from "@/lib/utils";

export type ComboboxLayout = "popover" | "inline";

type ComboboxContextValue = {
  listId: string;
  inputId: string;
  items: readonly string[];
  filtered: string[];
  open: boolean;
  setOpen: (v: boolean) => void;
  query: string;
  setQuery: (v: string) => void;
  highlighted: number;
  setHighlighted: Dispatch<SetStateAction<number>>;
  selected: string | null;
  select: (value: string) => void;
  layout: ComboboxLayout;
};

const ComboboxContext = createContext<ComboboxContextValue | null>(null);

function useComboboxContext(component: string): ComboboxContextValue {
  const ctx = useContext(ComboboxContext);
  if (!ctx) throw new Error(`${component} must be used within <Combobox>`);
  return ctx;
}

export function Combobox({
  items,
  value,
  onValueChange,
  layout = "popover",
  children,
}: {
  items: readonly string[];
  value?: string | null;
  onValueChange?: (value: string) => void;
  /** `inline`: list flows in document (e.g. sidebar). `popover`: absolute overlay. */
  layout?: ComboboxLayout;
  children: ReactNode;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const inputId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlighted, setHighlighted] = useState(0);
  const selected = value ?? null;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [...items];
    return items.filter(item => item.toLowerCase().includes(q));
  }, [items, query]);

  useEffect(() => {
    if (open) setHighlighted(0);
  }, [open, query, filtered.length]);

  const select = useCallback(
    (v: string) => {
      onValueChange?.(v);
      setOpen(false);
      setQuery("");
    },
    [onValueChange],
  );

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (rootRef.current?.contains(e.target as Node)) return;
      setOpen(false);
      setQuery("");
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  const ctx = useMemo<ComboboxContextValue>(
    () => ({
      listId,
      inputId,
      items,
      filtered,
      open,
      setOpen,
      query,
      setQuery,
      highlighted,
      setHighlighted,
      selected,
      select,
      layout,
    }),
    [
      listId,
      inputId,
      items,
      filtered,
      open,
      query,
      highlighted,
      selected,
      select,
      layout,
    ],
  );

  return (
    <ComboboxContext.Provider value={ctx}>
      <div ref={rootRef} className={layout === "popover" ? "relative w-full" : "w-full"}>
        {children}
      </div>
    </ComboboxContext.Provider>
  );
}

export function ComboboxInput({
  placeholder,
  className = "",
  displayValue,
}: {
  placeholder?: string;
  className?: string;
  /** Shown when the list is closed (e.g. selected label). */
  displayValue?: string;
}) {
  const {
    inputId,
    listId,
    open,
    setOpen,
    query,
    setQuery,
    filtered,
    highlighted,
    setHighlighted,
    select,
  } = useComboboxContext("ComboboxInput");
  const showQuery = open;
  const inputValue = showQuery ? query : displayValue ?? "";

  return (
    <input
      id={inputId}
      type="text"
      role="combobox"
      aria-expanded={open}
      aria-controls={listId}
      aria-autocomplete="list"
      autoComplete="off"
      placeholder={placeholder}
      value={inputValue}
      onChange={e => {
        setQuery(e.target.value);
        setOpen(true);
      }}
      onFocus={() => setOpen(true)}
      onKeyDown={e => {
        if (!open && (e.key === "ArrowDown" || e.key === "Enter")) {
          setOpen(true);
          return;
        }
        if (!open) return;
        if (e.key === "Escape") {
          e.preventDefault();
          setOpen(false);
          setQuery("");
          return;
        }
        if (e.key === "ArrowDown") {
          e.preventDefault();
          setHighlighted(h => Math.min(h + 1, Math.max(filtered.length - 1, 0)));
        }
        if (e.key === "ArrowUp") {
          e.preventDefault();
          setHighlighted(h => Math.max(h - 1, 0));
        }
        if (e.key === "Enter" && filtered.length > 0) {
          e.preventDefault();
          select(filtered[highlighted] ?? filtered[0]);
        }
      }}
      className={`w-full rounded-md border border-white/20 bg-black/25 px-3 py-2.5 text-[15px] leading-snug text-white placeholder:text-white/35 transition-[border-color,background-color] duration-200 focus:border-white/40 focus:bg-black/35 focus:outline-none ${className}`}
    />
  );
}

export function ComboboxContent({ children, className = "" }: { children: ReactNode; className?: string }) {
  const { open, listId, layout } = useComboboxContext("ComboboxContent");
  if (!open) return null;

  if (layout === "inline") {
    return (
      <div
        id={listId}
        role="listbox"
        className={cn(
          "relative z-10 mt-1.5 w-full overflow-y-auto rounded-lg border border-white/[0.06] bg-gradient-to-b from-white/[0.06] to-white/[0.02] shadow-none",
          className,
        )}
      >
        {children}
      </div>
    );
  }

  return (
    <div
      id={listId}
      role="listbox"
      className={`absolute z-[120] mt-1 max-h-52 w-full overflow-y-auto rounded-md border border-white/18 bg-[#142a1c] shadow-[0_12px_40px_rgba(0,0,0,0.35)] ${className}`}
    >
      {children}
    </div>
  );
}

export function ComboboxEmpty({ children, className = "" }: { children: ReactNode; className?: string }) {
  const { filtered } = useComboboxContext("ComboboxEmpty");
  if (filtered.length > 0) return null;
  return (
    <div className={`px-2.5 py-2 text-[12px] leading-snug text-white/45 ${className}`}>{children}</div>
  );
}

export function ComboboxList({
  children,
  className = "",
  itemClassName = "",
}: {
  children: (item: string) => ReactNode;
  className?: string;
  itemClassName?: string;
}) {
  const { filtered, highlighted, setHighlighted, select } = useComboboxContext("ComboboxList");
  return (
    <ul className={`py-0.5 ${className}`}>
      {filtered.map((item, i) => (
        <li
          key={item}
          role="option"
          aria-selected={i === highlighted}
          className={`transition-colors duration-150 ${i === highlighted ? "bg-white/[0.08]" : ""}`}
          onMouseEnter={() => setHighlighted(i)}
        >
          <button
            type="button"
            className={`w-full text-left px-2.5 py-2 text-[12px] leading-snug text-white/90 hover:bg-white/[0.06] ${itemClassName}`}
            onMouseDown={e => e.preventDefault()}
            onClick={() => select(item)}
          >
            {children(item)}
          </button>
        </li>
      ))}
    </ul>
  );
}

export function ComboboxItem({ value: _value, children }: { value: string; children: ReactNode }) {
  void _value;
  return <>{children}</>;
}
