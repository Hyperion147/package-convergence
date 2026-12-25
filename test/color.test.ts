import { describe, expect, it } from "vitest";
import { convertHexToOklch, convertOklchToHex, formatOklch, parseCssColor } from "../src/core";

describe("parseCssColor", () => {
  it("keeps alpha and omits it when opaque", () => {
    expect(parseCssColor("oklch(1 0 0 / 10%)")).toEqual({ l: 1, c: 0, h: 0, a: 0.1 });
    expect(parseCssColor("oklch(0.5 0.1 20)")).toEqual({ l: 0.5, c: 0.1, h: 20 });
  });

  it("reads bare channels as HSL only when they use percentages", () => {
    expect(parseCssColor("0.6 0.1 250")).toEqual({ l: 0.6, c: 0.1, h: 250 });
    expect(convertOklchToHex(parseCssColor("0 100% 50%")!)).toBe("#ff0000");
  });

  it("rejects text that is not a color", () => {
    expect(parseCssColor("")).toBeNull();
    expect(parseCssColor("oklch(0.5 0.1")).toBeNull();
    expect(parseCssColor("12px")).toBeNull();
  });
});

it("round-trips hex and formats alpha", () => {
  expect(convertOklchToHex(convertHexToOklch("#3b82f6"))).toBe("#3b82f6");
  expect(formatOklch({ l: 1, c: 0, h: 0, a: 0.1 })).toBe("oklch(1.0000 0.0000 0.000 / 0.1)");
});
