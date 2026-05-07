import { timingSafeEqual } from "node:crypto";

type InternalRequestOptions = {
  secrets: Array<string | undefined>;
  allowVercelCronHeaderInDevelopment?: boolean;
};

function configuredSecrets(secrets: Array<string | undefined>): string[] {
  return secrets.map(secret => secret?.trim()).filter((secret): secret is string => Boolean(secret));
}

function constantTimeEquals(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);

  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

export function isAuthorizedInternalRequest(
  request: Request,
  options: InternalRequestOptions,
): boolean {
  const secrets = configuredSecrets(options.secrets);
  const auth = request.headers.get("authorization");
  const token = auth?.startsWith("Bearer ") ? auth.slice("Bearer ".length).trim() : "";

  if (token && secrets.some(secret => constantTimeEquals(token, secret))) {
    return true;
  }

  if (
    process.env.NODE_ENV !== "production" &&
    options.allowVercelCronHeaderInDevelopment &&
    request.headers.get("x-vercel-cron") === "1"
  ) {
    return true;
  }

  return false;
}

