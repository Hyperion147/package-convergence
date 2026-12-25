import { OklchColor, ThemeBundle, ThemeConfig } from "../types";
import { ensureContrast, fixThemeContrast } from "./accessibility";
import { clampToSrgb } from "../utils/color";

export type ColorHarmony = "monochromatic" | "analogous" | "complementary" | "triadic";

export interface GenerateThemeOptions {
  /** How accent and chart hues relate to the seed. Default: "analogous". */
  harmony?: ColorHarmony;
  /** Chroma mixed into neutral surfaces. Default: 0.01. Ignored for grey seeds. */
  neutralChroma?: number;
}

export const COLOR_HARMONIES: ColorHarmony[] = [
  "monochromatic",
  "analogous",
  "complementary",
  "triadic",
];

const HUE_OFFSETS: Record<ColorHarmony, [accent: number, ...charts: number[]]> = {
  monochromatic: [0, 0, 0, 0, 0, 0],
  analogous: [30, 0, 30, -30, 60, -60],
  complementary: [180, 0, 180, 30, 210, -30],
  triadic: [120, 0, 120, 240, 60, 180],
};

const CHART_LIGHTNESS = {
  light: [0.58, 0.66, 0.48, 0.74, 0.4],
  dark: [0.7, 0.62, 0.78, 0.54, 0.84],
};

const GREY_THRESHOLD = 0.02;

const color = (l: number, c: number, h: number): OklchColor =>
  clampToSrgb({ l, c, h: ((h % 360) + 360) % 360 });

/**
 * Builds a full light and dark theme from one brand color. Every checked
 * foreground/background pair in the result meets WCAG AA.
 */
export const generateTheme = (
  seed: OklchColor,
  { harmony = "analogous", neutralChroma = 0.01 }: GenerateThemeOptions = {},
): ThemeBundle => {
  const isGrey = seed.c < GREY_THRESHOLD;
  const tint = isGrey ? 0 : neutralChroma;
  const [accentOffset, ...chartOffsets] = HUE_OFFSETS[harmony];
  const accentHue = seed.h + accentOffset;

  const build = (mode: "light" | "dark"): ThemeConfig => {
    const isLight = mode === "light";
    const neutral = (light: number, dark: number, strength = 1) =>
      color(isLight ? light : dark, tint * strength, seed.h);

    // Keep the brand color recognisable while leaving it visible on the canvas.
    const primary = color(
      isLight ? Math.min(seed.l, 0.7) : Math.max(seed.l, 0.65),
      seed.c,
      seed.h,
    );
    const onPrimary = ensureContrast(color(0.985, tint * 0.3, seed.h), primary);
    const foreground = neutral(0.18, 0.97);
    const accent = color(isLight ? 0.93 : 0.3, isGrey ? 0 : 0.045, accentHue);
    const muted = neutral(0.96, 0.24);
    const border = neutral(0.91, 0.29);
    const card = neutral(1, 0.19);
    const charts = CHART_LIGHTNESS[mode].map((l, index) =>
      color(l, isGrey ? 0 : Math.max(seed.c, 0.1), seed.h + chartOffsets[index]),
    );

    return fixThemeContrast({
      background: neutral(0.99, 0.15, 0.4),
      foreground,
      card,
      "card-foreground": foreground,
      popover: card,
      "popover-foreground": foreground,
      primary,
      "primary-foreground": onPrimary,
      secondary: neutral(0.95, 0.26, 1.5),
      "secondary-foreground": neutral(0.25, 0.97),
      muted,
      "muted-foreground": neutral(0.5, 0.7, 1.5),
      accent,
      "accent-foreground": neutral(0.25, 0.97),
      destructive: color(isLight ? 0.55 : 0.6, 0.21, 27),
      "destructive-foreground": color(0.985, 0, 0),
      border,
      input: border,
      ring: primary,
      "chart-1": charts[0],
      "chart-2": charts[1],
      "chart-3": charts[2],
      "chart-4": charts[3],
      "chart-5": charts[4],
      sidebar: neutral(0.975, 0.17),
      "sidebar-foreground": foreground,
      "sidebar-primary": primary,
      "sidebar-primary-foreground": onPrimary,
      "sidebar-accent": accent,
      "sidebar-accent-foreground": neutral(0.25, 0.97),
      "sidebar-border": border,
      "sidebar-ring": primary,
    });
  };

  return { light: build("light"), dark: build("dark") };
};
