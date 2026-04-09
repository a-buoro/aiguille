import { prisma } from "@/lib/prisma";

export function baseHandleFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "user";
  const slug = local
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  return slug || "user";
}

export async function ensureProfileForUser(opts: {
  userId: string;
  email: string;
  name?: string | null;
}) {
  const { userId, email, name } = opts;
  const existing = await prisma.profile.findUnique({ where: { userId } });
  if (existing) return existing;

  const base = baseHandleFromEmail(email);
  let handle = base;
  let n = 2;
  while (await prisma.profile.findUnique({ where: { handle } })) {
    handle = `${base}-${n}`;
    n += 1;
  }

  return prisma.profile.create({
    data: {
      userId,
      handle,
      displayName: name?.trim() || null,
    },
  });
}
