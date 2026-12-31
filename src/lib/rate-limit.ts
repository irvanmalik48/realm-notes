/**
 * Counts attempts per key in fixed windows. The counts live in this server instance only,
 * so they slow abuse down before it reaches realm-api, whose own limits still apply.
 */
export type Limiter = {
  /** Counts one attempt. Returns 0 when it is allowed, else the seconds to wait. */
  hit: (key: string, now?: number) => number;
};

type Window = { count: number; resetsAt: number };

export function createLimiter({
  max,
  windowMs,
  maxKeys = 10_000,
}: {
  max: number;
  windowMs: number;
  /** Most keys remembered at once, so that many callers cannot use up the memory. */
  maxKeys?: number;
}): Limiter {
  // Every window lasts equally long, so the oldest entry is always the first to expire
  const windows = new Map<string, Window>();

  return {
    hit(key, now = Date.now()) {
      for (const [oldest, window] of windows) {
        if (window.resetsAt > now && windows.size <= maxKeys) break;
        windows.delete(oldest);
      }
      const current = windows.get(key);
      if (!current) {
        windows.set(key, { count: 1, resetsAt: now + windowMs });
        return 0;
      }
      if (current.count >= max)
        return Math.max(1, Math.ceil((current.resetsAt - now) / 1000));
      current.count += 1;
      return 0;
    },
  };
}

/**
 * Phrases a wait, from a limiter or from a Retry-After header, for the person waiting.
 * `answer` is what realm-api said. Its first part is the reason; the rest only says to try
 * again later, which the exact time replaces.
 */
export function waitMessage(seconds: number, answer?: unknown): string {
  const said = typeof answer === "string" ? answer.split(/[.;]/)[0].trim() : "";
  const reason = said
    ? said.charAt(0).toUpperCase() + said.slice(1)
    : "Too many attempts";
  if (!Number.isFinite(seconds) || seconds <= 0)
    return `${reason}. Wait a minute and try again.`;
  if (seconds < 60) {
    const whole = Math.ceil(seconds);
    return `${reason}. Try again in ${whole} second${whole === 1 ? "" : "s"}.`;
  }
  const minutes = Math.ceil(seconds / 60);
  return `${reason}. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`;
}
