import { describe, expect, it } from "vitest";
import { dictionaries, format } from "@/lib/i18n/dictionaries";

function keys(obj: object, prefix = ""): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === "object" ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

describe("dictionaries", () => {
  it("German and English have the same keys and no empty strings", () => {
    expect(keys(dictionaries.en).sort()).toEqual(keys(dictionaries.de).sort());
    for (const dict of Object.values(dictionaries)) {
      for (const k of keys(dict)) {
        const value = k.split(".").reduce<unknown>((o, p) => (o as Record<string, unknown>)[p], dict);
        expect(value, k).not.toBe("");
      }
    }
  });

  it("formats placeholders", () => {
    expect(format("{n} Zutaten", { n: 3 })).toBe("3 Zutaten");
  });
});
