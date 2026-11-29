export function normalizeSource(source?: string | null) {
  const value = source?.trim().toLowerCase();
  if (!value) return "direct";
  return value.replace(/[^a-z0-9_-]/g, "").slice(0, 40) || "direct";
}
