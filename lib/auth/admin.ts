import { auth } from "@/auth";

/** Comma-separated allowlist of admin emails from the ADMIN_EMAILS env var. */
export function getAdminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map(value => value.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return getAdminEmails().includes(email.trim().toLowerCase());
}

/**
 * Returns the current session if the signed-in user is an admin, otherwise
 * null. Use in server components/actions to gate moderation tooling.
 */
export async function getAdminSession() {
  const session = await auth();
  if (!session?.user?.email || !isAdminEmail(session.user.email)) {
    return null;
  }
  return session;
}
