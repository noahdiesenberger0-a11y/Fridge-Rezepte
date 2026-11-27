import { parseQuantity, type Unit } from "./units";

export type BarcodeProduct = {
  barcode: string;
  name: string;
  brand: string | null;
  quantity: number | null;
  unit: Unit | null;
  imageUrl: string | null;
};

type OffProduct = {
  product_name?: string;
  product_name_de?: string;
  product_name_en?: string;
  generic_name?: string;
  brands?: string;
  quantity?: string;
  image_front_small_url?: string;
};

export const OFF_FIELDS = [
  "product_name",
  "product_name_de",
  "product_name_en",
  "generic_name",
  "brands",
  "quantity",
  "image_front_small_url",
].join(",");

export function isValidBarcode(code: string) {
  return /^\d{8,14}$/.test(code);
}

/** Maps an Open Food Facts API v2 response to our product shape. */
export function mapOffResponse(
  barcode: string,
  body: { status?: number; product?: OffProduct } | null,
  locale: "de" | "en",
): BarcodeProduct | null {
  const p = body?.product;
  if (!body || body.status !== 1 || !p) return null;

  const localized = locale === "de" ? p.product_name_de : p.product_name_en;
  const name = (localized || p.product_name || p.generic_name || "").trim();
  if (!name) return null;

  const parsed = parseQuantity(p.quantity);
  const brand = p.brands?.split(",")[0]?.trim() || null;

  return {
    barcode,
    name,
    brand,
    quantity: parsed?.quantity ?? null,
    unit: parsed?.unit ?? null,
    imageUrl: p.image_front_small_url ?? null,
  };
}
