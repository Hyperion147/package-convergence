import { describe, expect, it } from "vitest";
import {
  OklchColor,
  THEME_KEYS,
  THEME_PRESETS,
  clampToSrgb,
  getContrastRatio,
  scoreThemeAccessibility,
  validateThemeConfig,
} from "../src/core";

// Older palettes predate the sRGB and muted-text checks and are kept as published.
const NEW_PRESETS = ["tidepool", "afterglow", "flat-white", "velvet-rose", "wisteria", "voltage"];

const themes = THEME_PRESETS.flatMap(({ id, themes: { light, dark } }) => [
  { id, mode: "light", theme: light },
  { id, mode: "dark", theme: dark },
]);

it("has ten presets with unique ids", () => {
  expect(new Set(THEME_PRESETS.map(({ id }) => id)).size).toBe(10);
});

describe.each(themes)("$id $mode", ({ id, mode, theme }) => {
  it("is valid, passes AA, and matches its mode", () => {
    expect(validateThemeConfig(theme).issues).toEqual([]);
    expect(scoreThemeAccessibility(theme).pairs.filter((pair) => !pair.passesAA)).toEqual([]);
    expect(theme.background.l > theme.foreground.l).toBe(mode === "light");
  });

  it("keeps fills and charts distinct from the card", () => {
    const toLab = ({ l, c, h }: OklchColor) => {
      const angle = (h * Math.PI) / 180;
      return [l, c * Math.cos(angle), c * Math.sin(angle)];
    };
    const card = toLab(theme.card);
    const hidden = THEME_KEYS.filter(
      (key) =>
        /^(primary|secondary|accent|muted|destructive|border|chart-\d)$/.test(key) &&
        Math.hypot(...toLab(theme[key]).map((value, index) => value - card[index])) < 0.025,
    );
    expect(hidden).toEqual([]);
  });

  it.runIf(NEW_PRESETS.includes(id))("fits sRGB and keeps muted text readable", () => {
    const outside = THEME_KEYS.filter((key) => theme[key].c - clampToSrgb(theme[key]).c > 0.002);
    expect(outside.map((key) => [key, theme[key], clampToSrgb(theme[key]).c])).toEqual([]);
    for (const surface of [theme.background, theme.card]) {
      expect(getContrastRatio(theme["muted-foreground"], surface)).toBeGreaterThanOrEqual(4.5);
    }
    expect(getContrastRatio(theme.primary, theme.background)).toBeGreaterThanOrEqual(3);
  });
});
