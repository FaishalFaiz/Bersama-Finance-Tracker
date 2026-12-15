import type { NextRequest } from "next/server";

/**
 * Configuration type for a rate limiter.
 */
export interface RateLimiterConfig {
  /** Maximum number of allowed attempts. */
  max?: number;
  /** Window of time in milliseconds. */
  windowMs?: number;
  /** Penalty multiplier for repeated violations (exponential backoff). */
  multiplier?: number;
  /** Minimum delay in milliseconds after penalty. */
  minPenaltyMs?: number;
  /** Whether to skip rate limiting in development. */
  skipInDevelopment?: boolean;
}

/**
 * In-memory rate limiter (fallback when Redis is not configured).
 * Each request checks all previous entries and evicts expired ones.
 *
 * @key Unique identifier for the rate limit (e.g., "auth:login:192.168.1.1")
 * @returns {object} { allowed: boolean, retryAfterMs: number }
 */
export async function rateLimit(
  key: string,
  max: number,
  windowMs: number,
  config: RateLimiterConfig = {},
): Promise<{ allowed: boolean; retryAfterMs: number }> {
  const {
    multiplier = 1,
    minPenaltyMs = 0,
    skipInDevelopment = false,
  } = config;

  // Skip in development if configured
  if (skipInDevelopment && process.env.NODE_ENV === "development") {
    return { allowed: true, retryAfterMs: 0 };
  }

  // Get existing entries for this key
  const entriesKey = `rl:${key}`;
  const existingEntries: number[] = [];

  // Try to get existing entries from store
  try {
    const store = await getRateLimitStore();
    const stored = store.get(entriesKey);
    if (stored && Array.isArray(stored)) {
      existingEntries.push(...stored);
    }
  } catch {
    // Ignore store errors, fall back to in-memory only
  }

  const now = Date.now();

  // Filter out expired entries
  const validEntries = existingEntries.filter((t) => now - t < windowMs);

  // Calculate retry time if at limit
  let retryAfterMs = 0;
  if (validEntries.length >= max) {
    // Exponential backoff: oldest entry + windowMs * multiplier
    const oldest = Math.min(...validEntries);
    retryAfterMs = Math.max(0, oldest + windowMs - now);
    retryAfterMs = Math.ceil(retryAfterMs * (config.multiplier ?? 1));
    if (config.minPenaltyMs) {
      retryAfterMs = Math.max(retryAfterMs, config.minPenaltyMs);
    }
    return { allowed: false, retryAfterMs };
  }

  // Add current timestamp
  validEntries.push(now);

  // Store back (best effort)
  try {
    await setRateLimitStore(entriesKey, validEntries);
  } catch {
    // Store failure should not block the request
  }

  return { allowed: true, retryAfterMs: 0 };
}

/** Simple in-memory store (shared across requests in same process). */
const memoryStore = new Map<string, number[]>();

async function getRateLimitStore() {
  return {
    get: (key: string) => {
      const entries = memoryStore.get(key) ?? [];
      return entries;
    },
    set: (key: string, value: number[]) => {
      memoryStore.set(key, value);
    },
  };
}

async function setRateLimitStore(key: string, value: number[]) {
  memoryStore.set(key, value);
}

/**
 * Helper: Create a rate-limit middleware for Next.js routes.
 *
 * @param keyPrefix Prefix for the rate limit key (e.g., "auth:login")
 * @param max Max attempts
 * @param windowMs Window in ms
 * @param config Additional config
 * @returns Middleware function that returns a Response if rate-limited, or null to proceed
 */
export function createRateLimitMiddleware(
  keyPrefix: string,
  max: number,
  windowMs: number,
  config: RateLimiterConfig = {},
) {
  return async function rateLimitMiddleware(request: NextRequest) {
    // Use IP address as the key component
    const ip =
      (request.headers.get("x-forwarded-for")?.split(",")[0] ??
        request.headers.get("x-real-ip") ??
        "unknown") as string;
    const key = `${keyPrefix}:${ip}`;

    const result = await rateLimit(key, max, windowMs, config);

    if (!result.allowed) {
      const retrySeconds = Math.ceil(result.retryAfterMs / 1000);
      return new Response(
        JSON.stringify({
          error: "Too many requests",
          retryAfter: retrySeconds,
        }),
        {
          status: 429,
          headers: {
            "Content-Type": "application/json",
            "Retry-After": retrySeconds.toString(),
          },
        }
      );
    }

    // Continue to the handler
    return null;
  };
}