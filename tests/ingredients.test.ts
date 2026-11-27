import { describe, expect, it } from "vitest";
import { findIngredient, normalizeName } from "@/lib/ingredients";

const catalog = [
  { id: "1", name_de: "Tomaten", name_en: "Tomatoes" },
  { id: "2", name_de: "Kartoffeln", name_en: "Potatoes" },
  { id: "3", name_de: "Eier", name_en: "Eggs" },
  { id: "4", name_de: "Käse", name_en: "Cheese" },
  { id: "5", name_de: "Süßkartoffeln", name_en: "Sweet potatoes" },
];

describe("findIngredient", () => {
  it.each([
    ["Tomaten", "1"], ["tomate", "1"], ["Tomato", "1"], ["  TOMATEN ", "1"],
    ["Kartoffel", "2"], ["potato", "2"],
    ["Eier", "3"], ["egg", "3"],
    ["Kaese", "4"], ["käse", "4"],
    ["Süsskartoffel", "5"], ["sweet potato", "5"],
  ])("matches %s", (name, id) => {
    expect(findIngredient(name, catalog)?.id).toBe(id);
  });

  it("returns null for unknown names", () => {
    expect(findIngredient("Drachenfrucht", catalog)).toBeNull();
    expect(findIngredient("", catalog)).toBeNull();
  });
});

describe("normalizeName", () => {
  it("strips accents and punctuation", () => {
    expect(normalizeName("Crème-fraîche!")).toBe("creme fraiche");
  });
});
