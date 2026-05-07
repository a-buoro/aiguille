import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { isAuthorizedInternalRequest } from "@/lib/security/internal-request";

export async function GET(request: Request) {
  if (
    process.env.NODE_ENV === "production" &&
    !isAuthorizedInternalRequest(request, {
      secrets: [process.env.HEALTHCHECK_SECRET, process.env.CRON_SECRET],
    })
  ) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { ok: false, error: "db_unreachable" },
      { status: 503 },
    );
  }
}
