// src/server/middleware/rateLimiter.ts
import { NextRequest, NextResponse } from 'next/server';

interface RateLimitEntry {
  count: number;
  windowStart: number;
}

// In-memory store — resets on server restart, which is fine for a single-server deploy
// For multi-server production, replace this with Redis
const store = new Map<string, RateLimitEntry>();

interface RateLimitOptions {
  windowMs: number;  // Time window in milliseconds
  max: number;       // Max requests per window
}

function getClientIp(req: NextRequest): string {
  // Check common proxy headers first, fall back to a default
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0].trim() ??
    req.headers.get('x-real-ip') ??
    'unknown'
  );
}

/**
 * HOF that wraps a route handler with rate limiting.
 * Usage: export const POST = withRateLimit({ windowMs: 60_000, max: 10 })(handler)
 *
 * Designed to be composed with withAuth:
 * export const POST = withRateLimit(...)(withAuth(handler))
 */
export function withRateLimit(options: RateLimitOptions) {
  const { windowMs, max } = options;

  // Periodically clean up expired entries to prevent memory leaks
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of store.entries()) {
      if (now - entry.windowStart > windowMs) {
        store.delete(key);
      }
    }
  }, windowMs);

  return function (handler: Function) {
    return async function (req: NextRequest, ctx: any) {
      const ip = getClientIp(req);
      const key = `${ip}:${req.nextUrl.pathname}`;
      const now = Date.now();

      const entry = store.get(key);

      // If no entry or window has expired, start a fresh window
      if (!entry || now - entry.windowStart > windowMs) {
        store.set(key, { count: 1, windowStart: now });
        return handler(req, ctx);
      }

      // Within window — increment count
      entry.count += 1;

      if (entry.count > max) {
        const retryAfterSec = Math.ceil((entry.windowStart + windowMs - now) / 1000);

        return NextResponse.json(
          { error: 'Too many requests, please try again later' },
          {
            status: 429,
            headers: {
              'Retry-After': String(retryAfterSec),
              'X-RateLimit-Limit': String(max),
              'X-RateLimit-Remaining': '0',
              'X-RateLimit-Reset': String(Math.ceil((entry.windowStart + windowMs) / 1000)),
            },
          }
        );
      }

      // Add rate limit headers to successful responses too — good API practice
      const response = await handler(req, ctx);
      response.headers.set('X-RateLimit-Limit', String(max));
      response.headers.set('X-RateLimit-Remaining', String(max - entry.count));
      response.headers.set('X-RateLimit-Reset', String(Math.ceil((entry.windowStart + windowMs) / 1000)));

      return response;
    };
  };
}