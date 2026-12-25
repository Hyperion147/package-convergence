import { describe, expect, it } from "vitest";
import {
  COLOR_HARMONIES,
  LIGHT_THEME,
  PRESETS,
  convertHexToOklch,
  ensureContrast,
  fixThemeContrast,
  generateTheme,
  getContrastRatio,
  scoreThemeAccessibility,
  validateThemeConfig,
} from "../src/core";

const WHITE = { l: 1, c: 0, h: 0 };
const BLACK = { l: 0, c: 0, h: 0 };

describe("contrast", () => {
  it("matches WCAG reference values", () => {
    expect(getContrastRatio(BLACK, WHITE)).toBeCloseTo(21, 5);
    expect(getContrastRatio(convertHexToOklch("#767676"), WHITE)).toBeCloseTo(4.54, 2);
  });

  it("composites translucent colors", () => {
    expect(getContrastRatio({ ...BLACK, a: 0 }, WHITE)).toBeCloseTo(1, 5);
    expect(getContrastRatio(WHITE, { ...WHITE, a: 0.1 }, BLACK)).toBeGreaterThan(15);
  });

  it("leaves passing colors alone and nudges failing ones", () => {
    const pass = { l: 0.2, c: 0.05, h: 100 };
    expect(ensureContrast(pass, WHITE)).toBe(pass);

    const fixed = ensureContrast({ l: 0.8, c: 0.1, h: 250 }, WHITE);
    expect(getContrastRatio(fixed, WHITE)).toBeGreaterThanOrEqual(4.5);
    expect(getContrastRatio(fixed, WHITE)).toBeLessThan(4.8);
    expect(fixed.h).toBe(250);
  });

  it("falls back to the best extreme when the target is unreachable", () => {
    expect([0, 1]).toContain(ensureContrast({ l: 0.5, c: 0, h: 0 }, { l: 0.6, c: 0, h: 0 }, 21).l);
  });

  it("fixes only failing foregrounds", () => {
    const broken = { ...LIGHT_THEME, "muted-foreground": { l: 0.9, c: 0, h: 0 } };
    expect(scoreThemeAccessibility(broken).failingPairs).toBe(1);
    const fixed = fixThemeContrast(broken);
    expect(scoreThemeAccessibility(fixed).failingPairs).toBe(0);
    expect({ ...fixed, "muted-foreground": null }).toEqual({ ...broken, "muted-foreground": null });
  });

  it.each(Object.entries(PRESETS))("%s preset passes AA", (_name, theme) => {
    expect(scoreThemeAccessibility(theme).failingPairs).toBe(0);
  });
});

describe("generateTheme", () => {
  const seeds = ["#3b82f6", "#facc15", "#ef4444", "#00ff00", "#000000", "#ffffff", "#808080"];

  it.each(seeds)("builds valid AA themes from %s", (hex) => {
    for (const harmony of COLOR_HARMONIES) {
      const themes = generateTheme(convertHexToOklch(hex), { harmony });
      for (const theme of [themes.light, themes.dark]) {
        expect(validateThemeConfig(theme).issues).toEqual([]);
        expect(scoreThemeAccessibility(theme).failingPairs).toBe(0);
      }
    }
  });

  it("keeps a mid-tone brand color and avoids tinting grey seeds", () => {
    const seed = convertHexToOklch("#3b82f6");
    const { primary } = generateTheme(seed).light;
    expect(primary.l).toBeCloseTo(seed.l, 2);
    expect(primary.h).toBeCloseTo(seed.h, 2);
    expect(generateTheme(convertHexToOklch("#808080")).light["chart-1"].c).toBe(0);
  });
});
