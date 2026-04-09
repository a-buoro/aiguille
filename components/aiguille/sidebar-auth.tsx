"use client";

import { signOut, useSession } from "next-auth/react";
import Link from "next/link";

export function SidebarAuth() {
  const { status } = useSession();

  if (status === "loading") {
    return <span className="text-white/40 text-[10px] uppercase tracking-widest">…</span>;
  }

  if (status === "authenticated") {
    return (
      <div className="flex flex-col gap-2 text-[10px] uppercase tracking-[0.2em]">
        <Link
          href="/memories/new"
          className="text-white/90 hover:text-white underline underline-offset-4 decoration-white/30"
        >
          New memory
        </Link>
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/memories" })}
          className="text-left text-white/60 hover:text-white/90"
        >
          Sign out
        </button>
      </div>
    );
  }

  return (
    <Link
      href="/memories/sign-in"
      className="text-[10px] uppercase tracking-[0.2em] text-white/90 hover:text-white underline underline-offset-4 decoration-white/30"
    >
      Sign in
    </Link>
  );
}
