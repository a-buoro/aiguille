import type { Profile } from "@prisma/client";
import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export type RequireSessionProfileResult =
  | { profile: Profile; userId: string }
  | { response: NextResponse };

export async function requireSessionProfile(): Promise<RequireSessionProfileResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { response: NextResponse.json({ error: "unauthorized" }, { status: 401 }) };
  }

  const profile = await prisma.profile.findUnique({
    where: { userId: session.user.id },
  });

  if (!profile) {
    return { response: NextResponse.json({ error: "no_profile" }, { status: 400 }) };
  }

  return { profile, userId: session.user.id };
}
