// Per-instance burst protection in addition to Supabase's rate limits.
// Only trust the IP supplied by Vercel. Never key counters by a submitted email.
const buckets = new Map();
const windowMs = 10 * 60_000;

export function allowAttempt(action, ip, now = Date.now()) {
  if (!ip) return true;
  const key = action + ":" + ip;
  const entry = buckets.get(key);
  if (entry && now < entry.until) {
    return ++entry.count <= (action === "reset" ? 3 : 8);
  }
  buckets.delete(key);
  if (buckets.size >= 4096) buckets.delete(buckets.keys().next().value);
  buckets.set(key, { count: 1, until: now + windowMs });
  return true;
}
