/**
 * Sliding-window limiter kept in memory. Edge Function instances come and go and there can be
 * several at once, so this is a best-effort guard against accidents and abuse.
 * Judge0's own limits (and your provider's quota) are the real ceiling; see PHASE4.md.
 */
export class RateLimiter {
  private hits = new Map<string, number[]>();
  constructor(private limits: { windowMs: number; max: number }[]) {}

  /** Returns 0 if the request is allowed, otherwise the number of seconds to wait. */
  check(key: string, now = Date.now()): number {
    const longest = Math.max(...this.limits.map((l) => l.windowMs));
    const times = (this.hits.get(key) ?? []).filter((t) => now - t < longest);
    for (const { windowMs, max } of this.limits) {
      const inWindow = times.filter((t) => now - t < windowMs);
      if (inWindow.length >= max) {
        this.hits.set(key, times);
        return Math.max(1, Math.ceil((inWindow[0] + windowMs - now) / 1000));
      }
    }
    times.push(now);
    this.hits.set(key, times);
    if (this.hits.size > 5000) for (const [k, v] of this.hits) if (!v.some((t) => now - t < longest)) this.hits.delete(k);
    return 0;
  }
}
