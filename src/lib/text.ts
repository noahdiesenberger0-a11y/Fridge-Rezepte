/** Splits a comma separated list, trims, removes empties and duplicates. */
export function parseList(input: string | null | undefined, max = 30) {
  if (!input) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of input.split(/[,;\n]/)) {
    const item = raw.trim().slice(0, 60);
    const key = item.toLowerCase();
    if (item && !seen.has(key)) {
      seen.add(key);
      out.push(item);
    }
    if (out.length >= max) break;
  }
  return out;
}
