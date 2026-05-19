const OAUTH_AVATAR_HOST_SUFFIXES = [
  "googleusercontent.com",
  "ggpht.com",
  "graph.facebook.com",
  "fbcdn.net",
  "platform-lookaside.fbsbx.com",
  "avatars.githubusercontent.com",
] as const;

/** First letter of username (handle), then display name — uppercase. */
export function profileAvatarMonogram(
  displayName: string,
  handle?: string,
): string {
  const fromHandle = handle?.replace(/^@/, "").trim();
  if (fromHandle?.[0]) return fromHandle[0].toUpperCase();

  const fromName = displayName.trim();
  if (fromName[0]) return fromName[0].toUpperCase();

  return "?";
}

/** True when the URL is a user-uploaded avatar (not an OAuth provider default). */
export function isCustomProfileImage(url: string | null | undefined): boolean {
  if (!url?.trim()) return false;
  const trimmed = url.trim();
  if (!/^https:\/\//i.test(trimmed)) return false;

  try {
    const host = new URL(trimmed).hostname.toLowerCase();
    if (
      OAUTH_AVATAR_HOST_SUFFIXES.some(
        suffix => host === suffix || host.endsWith(`.${suffix}`),
      )
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function resolveProfileImageUrl(
  url: string | null | undefined,
): string | null {
  return isCustomProfileImage(url) ? url!.trim() : null;
}
