"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";

type BackLinkProps = {
  href: string;
  label: string;
  className?: string;
};

export function BackLink({ href, label, className }: BackLinkProps) {
  return (
    <Link
      href={href}
      className={[
        "inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5",
        "text-[10px] font-medium uppercase tracking-[0.2em] text-white/68 transition-colors",
        "hover:border-white/14 hover:bg-white/[0.04] hover:text-white",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
      <span>{label}</span>
    </Link>
  );
}
