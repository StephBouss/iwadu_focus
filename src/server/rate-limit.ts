export type RateLimiter = (key: string) => boolean;

type RateLimitOptions = { limit: number; windowMs: number; now?: () => number };

const MAX_TRACKED_KEYS = 5000;

// Frein simple en mémoire : chaque instance du serveur a son propre compteur.
export function createRateLimiter({ limit, windowMs, now = Date.now }: RateLimitOptions): RateLimiter {
  const hits = new Map<string, number[]>();
  return (key) => {
    const time = now();
    const recent = (hits.get(key) ?? []).filter((hit) => time - hit < windowMs);
    if (recent.length >= limit) {
      hits.set(key, recent);
      return false;
    }
    recent.push(time);
    hits.set(key, recent);
    if (hits.size > MAX_TRACKED_KEYS) {
      for (const [trackedKey, trackedHits] of hits) {
        if (trackedHits.every((hit) => time - hit >= windowMs)) hits.delete(trackedKey);
      }
    }
    return true;
  };
}
