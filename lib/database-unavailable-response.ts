import { NextResponse } from "next/server";

import { isDatabaseConfigured } from "@/lib/is-database-configured";

const PAYLOAD = {
  error: "database_not_configured" as const,
  message: "Set DATABASE_URL in .env.local and run npx prisma db push.",
};

export function databaseUnavailableResponse() {
  return NextResponse.json(PAYLOAD, { status: 503 });
}

/** Use at the top of handlers that need Prisma. */
export function requireDatabase(): NextResponse | null {
  if (!isDatabaseConfigured()) return databaseUnavailableResponse();
  return null;
}
