import { describe, expect, it } from "vitest";
import { isValidBarcode, mapOffResponse } from "@/lib/openfoodfacts";

const nutella = {
  status: 1,
  product: {
    product_name: "Nutella",
    product_name_de: "Nutella Nuss-Nougat-Creme",
    product_name_en: "",
    brands: "Ferrero, Nutella",
    quantity: "400 g",
    image_front_small_url: "https://images.openfoodfacts.org/images/products/x.jpg",
  },
};

describe("mapOffResponse", () => {
  it("prefers the localized name and parses the quantity", () => {
    expect(mapOffResponse("3017624010701", nutella, "de")).toEqual({
      barcode: "3017624010701",
      name: "Nutella Nuss-Nougat-Creme",
      brand: "Ferrero",
      quantity: 400,
      unit: "g",
      imageUrl: "https://images.openfoodfacts.org/images/products/x.jpg",
    });
  });

  it("falls back to the generic name when the locale has none", () => {
    expect(mapOffResponse("3017624010701", nutella, "en")?.name).toBe("Nutella");
  });

  it("returns null when the product is unknown or nameless", () => {
    expect(mapOffResponse("123", { status: 0 }, "de")).toBeNull();
    expect(mapOffResponse("123", null, "de")).toBeNull();
    expect(mapOffResponse("123", { status: 1, product: { quantity: "1 l" } }, "de")).toBeNull();
  });

  it("keeps quantity empty when it cannot be parsed", () => {
    const p = mapOffResponse("123", { status: 1, product: { product_name: "Tee", quantity: "20 Beutel" } }, "de");
    expect(p).toMatchObject({ name: "Tee", quantity: null, unit: null });
  });
});

describe("isValidBarcode", () => {
  it("accepts EAN-8 to GTIN-14 digits only", () => {
    expect(isValidBarcode("12345678")).toBe(true);
    expect(isValidBarcode("3017624010701")).toBe(true);
    expect(isValidBarcode("1234567")).toBe(false);
    expect(isValidBarcode("12345678a")).toBe(false);
    expect(isValidBarcode("../../etc")).toBe(false);
  });
});
