/**
 * Einfache Begrenzung pro Schlüssel (z. B. IP) im Arbeitsspeicher. Reicht für einen einzelnen Server;
 * bei mehreren Instanzen müsste das in eine gemeinsame Datenbank (z. B. Redis).
 */
export function createRateLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (key: string, now = Date.now()): boolean => {
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= limit) {
      hits.set(key, recent);
      return false;
    }
    recent.push(now);
    hits.set(key, recent);
    if (hits.size > 10_000) for (const [k, v] of hits) if (v.every((t) => now - t >= windowMs)) hits.delete(k);
    return true;
  };
}
