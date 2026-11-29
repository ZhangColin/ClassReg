const hits = new Map<string, number[]>();

export function assertRateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs);

  if (recent.length >= limit) {
    throw new Error("提交过于频繁，请过一会儿再试。");
  }

  recent.push(now);
  hits.set(key, recent);
}
