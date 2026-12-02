export type RateLimiter = (key: string) => boolean;

type RateLimitOptions = { limit: number; windowMs: number; now?: () => number; maxKeys?: number };

const MAX_TRACKED_KEYS = 5000;

// Frein simple en mémoire : chaque instance du serveur a son propre compteur.
// La table ne dépasse jamais maxKeys adresses : on retire d'abord les adresses expirées, puis les plus anciennes.
export function createRateLimiter({ limit, windowMs, now = Date.now, maxKeys = MAX_TRACKED_KEYS }: RateLimitOptions): RateLimiter {
  const hits = new Map<string, number[]>();

  const makeRoom = (time: number) => {
    for (const [trackedKey, trackedHits] of hits) {
      if (trackedHits.every((hit) => time - hit >= windowMs)) hits.delete(trackedKey);
    }
    // La Map garde l'ordre d'insertion : la première clé est la moins récemment vue.
    for (const trackedKey of hits.keys()) {
      if (hits.size < maxKeys) break;
      hits.delete(trackedKey);
    }
  };

  return (key) => {
    const time = now();
    const recent = (hits.get(key) ?? []).filter((hit) => time - hit < windowMs);
    // Remise en fin de Map : l'ordre reflète la dernière visite.
    hits.delete(key);
    if (recent.length >= limit) {
      hits.set(key, recent);
      return false;
    }
    if (hits.size >= maxKeys) makeRoom(time);
    recent.push(time);
    hits.set(key, recent);
    return true;
  };
}
