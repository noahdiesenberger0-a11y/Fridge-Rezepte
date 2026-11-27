export const UNITS = ["g", "kg", "ml", "l", "pcs", "pack"] as const;
export type Unit = (typeof UNITS)[number];
export type BaseUnit = "g" | "ml" | "pcs" | "pack";

export function isUnit(value: unknown): value is Unit {
  return typeof value === "string" && (UNITS as readonly string[]).includes(value);
}

const UNIT_ALIASES: Record<string, Unit> = {
  g: "g", gr: "g", gramm: "g", gram: "g", grams: "g",
  kg: "kg", kilo: "kg", kilogramm: "kg",
  mg: "g",
  ml: "ml", milliliter: "ml",
  cl: "ml",
  dl: "ml",
  l: "l", lt: "l", liter: "l", litre: "l",
  stk: "pcs", "stück": "pcs", stueck: "pcs", pcs: "pcs", pc: "pcs", piece: "pcs", pieces: "pcs", x: "pcs",
  pkg: "pack", packung: "pack", pack: "pack", pck: "pack",
};

/** Factor that converts the alias to its canonical unit (e.g. cl -> ml is 10). */
const ALIAS_FACTOR: Record<string, number> = { mg: 0.001, cl: 10, dl: 100 };

export type ParsedQuantity = { quantity: number; unit: Unit };

function toNumber(raw: string) {
  return Number(raw.replace(",", "."));
}

/**
 * Parses free-text quantities as found on packaging or in Open Food Facts,
 * e.g. "500 g", "1,5 l", "6 x 0.33 l", "2 Stück", "330ml".
 * Returns null when nothing sensible can be read.
 */
export function parseQuantity(input: string | null | undefined): ParsedQuantity | null {
  if (!input) return null;
  const text = input.toLowerCase().replace(/\s+/g, " ").trim();

  const multi = text.match(/^(\d+)\s*[x×*]\s*(\d+(?:[.,]\d+)?)\s*([a-zäöü]+)/);
  if (multi) {
    const single = parseQuantity(`${multi[2]} ${multi[3]}`);
    if (single) return { quantity: round(single.quantity * Number(multi[1])), unit: single.unit };
  }

  const match = text.match(/(\d+(?:[.,]\d+)?)\s*([a-zäöü]+)?/);
  if (!match) return null;
  const value = toNumber(match[1]);
  if (!Number.isFinite(value) || value <= 0) return null;

  const alias = match[2] ?? "pcs";
  const unit = UNIT_ALIASES[alias];
  if (!unit) return null;
  return { quantity: round(value * (ALIAS_FACTOR[alias] ?? 1)), unit };
}

/** Converts to the base unit used for comparing and summing amounts. */
export function toBase(quantity: number, unit: Unit): { value: number; unit: BaseUnit } {
  switch (unit) {
    case "kg":
      return { value: round(quantity * 1000), unit: "g" };
    case "l":
      return { value: round(quantity * 1000), unit: "ml" };
    default:
      return { value: quantity, unit };
  }
}

/** Picks a readable unit: 1500 g -> 1.5 kg, 250 ml stays 250 ml. */
export function humanize(quantity: number, unit: Unit): ParsedQuantity {
  const base = toBase(quantity, unit);
  if (base.unit === "g" && base.value >= 1000) return { quantity: round(base.value / 1000), unit: "kg" };
  if (base.unit === "ml" && base.value >= 1000) return { quantity: round(base.value / 1000), unit: "l" };
  return { quantity: base.value, unit: base.unit };
}

export function formatQuantity(quantity: number, locale: string) {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(quantity);
}

function round(value: number) {
  return Math.round(value * 1000) / 1000;
}
