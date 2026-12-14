import "server-only";

/**
 * Best-effort per-chat throttle for AI-backed work (photos).
 * Serverless instances are recycled, so this is a comfort limit only — the
 * hard cap is the per-user daily quota in `usage_counters`.
 */
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 8;
const MIN_GAP_MS = 1_200;
const MAX_TRACKED_CHATS = 2_000;

const hits = new Map<number, number[]>();

export interface RateLimitDecision {
  allowed: boolean;
  retryAfterMs: number;
}

export function checkChatRateLimit(
  chatId: number,
  now = Date.now(),
): RateLimitDecision {
  const recent = (hits.get(chatId) ?? []).filter(
    (timestamp) => now - timestamp < WINDOW_MS,
  );

  const last = recent.at(-1);
  if (last !== undefined && now - last < MIN_GAP_MS) {
    hits.set(chatId, recent);
    return { allowed: false, retryAfterMs: MIN_GAP_MS - (now - last) };
  }

  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(chatId, recent);
    return { allowed: false, retryAfterMs: WINDOW_MS - (now - recent[0]) };
  }

  recent.push(now);
  hits.set(chatId, recent);

  if (hits.size > MAX_TRACKED_CHATS) {
    const oldest = hits.keys().next().value;
    if (oldest !== undefined) hits.delete(oldest);
  }

  return { allowed: true, retryAfterMs: 0 };
}
