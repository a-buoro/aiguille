/**
 * Resolves the canonical absolute base URL of the site, without a trailing
 * slash. Order of precedence:
 *   1. NEXT_PUBLIC_SITE_URL (explicit production domain)
 *   2. AUTH_URL / NEXTAUTH_URL (already configured for auth callbacks)
 *   3. VERCEL_URL (preview / runtime fallback, needs https:// prefix)
 *   4. localhost (development default)
 */
export function getSiteUrl(): string {
  const explicit =
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.AUTH_URL ??
    process.env.NEXTAUTH_URL;
  if (explicit) return explicit.replace(/\/$/, "");

  const vercel = process.env.VERCEL_URL;
  if (vercel) return `https://${vercel.replace(/\/$/, "")}`;

  return "http://localhost:3000";
}

export const SITE_NAME = "L'Aiguille";
export const SITE_DESCRIPTION =
  "The greatest victories, forever — share and relive your sporting memories.";
