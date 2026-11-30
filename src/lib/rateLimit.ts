const MAX_BUCKETS = 10_000;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

/**
 * Client IP for rate limiting. On Vercel `x-real-ip` is set by the platform and cannot be
 * spoofed; `x-forwarded-for` is only a fallback for other hosts.
 */
export function getClientIp(request: Request): string {
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return "unknown";
}

function pruneBuckets(now: number): void {
  for (const [key, bucket] of rateBuckets) {
    if (now > bucket.resetAt) rateBuckets.delete(key);
  }
  // Still too many live buckets (e.g. IP-rotation flood): drop oldest insertions.
  while (rateBuckets.size >= MAX_BUCKETS) {
    const oldest = rateBuckets.keys().next().value;
    if (oldest === undefined) break;
    rateBuckets.delete(oldest);
  }
}

/** Fixed-window, per-instance rate limiter. Returns false when the caller is over the limit. */
export function checkRateLimit(
  ip: string,
  bucketName: string,
  maxRequests: number,
  windowMs: number
): boolean {
  const now = Date.now();
  const key = `${bucketName}:${ip}`;
  const existing = rateBuckets.get(key);

  if (!existing || now > existing.resetAt) {
    if (rateBuckets.size >= MAX_BUCKETS) pruneBuckets(now);
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (existing.count >= maxRequests) {
    return false;
  }

  existing.count += 1;
  return true;
}

/**
 * Requires `Content-Type: application/json`. Cross-site pages cannot send that header without
 * a CORS preflight (which these routes do not grant), so this blocks cross-origin form/beacon abuse.
 */
export function isJsonRequest(request: Request): boolean {
  return (request.headers.get("content-type") || "").toLowerCase().startsWith("application/json");
}

/** Returns the value if it is a string, otherwise "". */
export function str(value: unknown): string {
  return typeof value === "string" ? value : "";
}
