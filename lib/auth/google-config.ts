function isConfiguredValue(value: string | undefined): value is string {
  if (!value?.trim()) return false;
  const normalized = value.trim().toLowerCase();
  if (normalized.startsWith("replace-with")) return false;
  if (normalized.includes("your-google") || normalized.includes("xxx")) return false;
  return true;
}

export function isGoogleAuthConfigured(): boolean {
  return (
    isConfiguredValue(process.env.GOOGLE_CLIENT_ID) &&
    isConfiguredValue(process.env.GOOGLE_CLIENT_SECRET)
  );
}
