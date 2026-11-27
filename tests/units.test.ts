import { describe, expect, it } from "vitest";
import { humanize, parseQuantity, toBase } from "@/lib/units";

describe("parseQuantity", () => {
  it.each([
    ["500 g", { quantity: 500, unit: "g" }],
    ["500g", { quantity: 500, unit: "g" }],
    ["1,5 l", { quantity: 1.5, unit: "l" }],
    ["1.5 L", { quantity: 1.5, unit: "l" }],
    ["330ml", { quantity: 330, unit: "ml" }],
    ["75 cl", { quantity: 750, unit: "ml" }],
    ["6 x 0,33 l", { quantity: 1.98, unit: "l" }],
    ["4 × 125 g", { quantity: 500, unit: "g" }],
    ["2 Stück", { quantity: 2, unit: "pcs" }],
    ["10", { quantity: 10, unit: "pcs" }],
    ["1 kg", { quantity: 1, unit: "kg" }],
    ["500 g e", { quantity: 500, unit: "g" }],
  ])("parses %s", (input, expected) => {
    expect(parseQuantity(input)).toEqual(expected);
  });

  it.each([[""], [null], [undefined], ["ohne Angabe"], ["0 g"], ["3 Tassen"]])("returns null for %s", (input) => {
    expect(parseQuantity(input)).toBeNull();
  });
});

describe("toBase / humanize", () => {
  it("converts kg and l to base units", () => {
    expect(toBase(1.5, "kg")).toEqual({ value: 1500, unit: "g" });
    expect(toBase(0.25, "l")).toEqual({ value: 250, unit: "ml" });
    expect(toBase(3, "pcs")).toEqual({ value: 3, unit: "pcs" });
  });

  it("picks a readable unit", () => {
    expect(humanize(1500, "g")).toEqual({ quantity: 1.5, unit: "kg" });
    expect(humanize(250, "ml")).toEqual({ quantity: 250, unit: "ml" });
    expect(humanize(0.5, "kg")).toEqual({ quantity: 500, unit: "g" });
  });
});
