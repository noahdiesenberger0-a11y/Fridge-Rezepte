import { describe, expect, it } from "vitest";
import { generateInviteCode, normalizeInviteCode } from "@/lib/invite";
import { parseList } from "@/lib/text";

describe("invite codes", () => {
  it("generates codes without ambiguous characters", () => {
    for (let i = 0; i < 200; i++) {
      const code = generateInviteCode();
      expect(code).toMatch(/^[A-HJKMNP-Z2-9]{8}$/);
    }
  });

  it("matches the database check constraint", () => {
    expect(generateInviteCode()).toMatch(/^[A-Z0-9]{6,12}$/);
  });

  it("normalizes typed codes", () => {
    expect(normalizeInviteCode(" abcd-2345 ")).toBe("ABCD2345");
  });
});

describe("parseList", () => {
  it("splits, trims and de-duplicates", () => {
    expect(parseList("Koriander, Pilze; koriander,,  Oliven ")).toEqual(["Koriander", "Pilze", "Oliven"]);
    expect(parseList("")).toEqual([]);
  });
});
