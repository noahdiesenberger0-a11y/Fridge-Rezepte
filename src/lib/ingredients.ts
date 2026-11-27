export type CatalogEntry = { id: string; name_de: string; name_en: string };

/** Lowercase, spell out umlauts (ä -> ae) and strip other accents. */
export function normalizeName(name: string) {
  return name
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stem(word: string) {
  const stemmed = word.replace(/(en|es|n|s|e)$/, "");
  // Very short stems would match too much (e.g. "ei" vs "eis").
  return stemmed.length >= 3 ? stemmed : word;
}

/** Finds the catalog ingredient a free-text name refers to, if any. */
export function findIngredient<T extends CatalogEntry>(name: string, catalog: T[]): T | null {
  const target = normalizeName(name);
  if (!target) return null;
  const targetStem = stem(target);

  for (const entry of catalog) {
    for (const candidate of [entry.name_de, entry.name_en]) {
      const n = normalizeName(candidate);
      if (n === target || stem(n) === targetStem) return entry;
    }
  }
  return null;
}
