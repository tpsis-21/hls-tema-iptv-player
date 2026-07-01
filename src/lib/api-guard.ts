import { checkRateLimit, getClientIp, rateLimitResponse } from './rate-limit';

export function enforcePublicRateLimit(request: Request, route: string): Response | null {
  const ip = getClientIp(request);
  const result = checkRateLimit(`${route}:${ip}`);
  if (!result.ok) return rateLimitResponse(result.retryAfterSec);
  return null;
}
