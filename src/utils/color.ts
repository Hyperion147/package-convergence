import { clampChroma, converter, formatHex } from "culori";
import type { Oklch } from "culori";
import { OklchColor } from "../types";

/** Below this, a color is grey to within rounding. */
const GREY_CHROMA = 0.0005;

const toOklch = converter("oklch");
const toRgb = converter("rgb");

export interface RgbChannels {
  r: number;
  g: number;
  b: number;
}

const toCulori = (color: OklchColor): Oklch => ({
  mode: "oklch",
  l: color.l,
  c: color.c,
  h: color.h,
});

const fromCulori = (color: Oklch): OklchColor => {
  // Conversion rounding can put white slightly above 1.
  const result: OklchColor = { l: Math.min(color.l || 0, 1), c: color.c || 0, h: color.h || 0 };
  // Greys have no hue. CSS tools that convert color spaces leave an arbitrary one behind.
  if (result.c < GREY_CHROMA) {
    result.c = 0;
    result.h = 0;
  }
  if (color.alpha !== undefined && color.alpha < 1) {
    result.a = color.alpha;
  }
  return result;
};

const clampChannel = (value: number) => Math.min(1, Math.max(0, value));

/** Converts to sRGB channels in the 0-1 range, clipping out-of-gamut values. Ignores alpha. */
export const convertOklchToRgb = (color: OklchColor): RgbChannels => {
  const { r, g, b } = toRgb(toCulori(color));
  return { r: clampChannel(r), g: clampChannel(g), b: clampChannel(b) };
};

/** Converts to a six-digit hex string. Ignores alpha. */
export const convertOklchToHex = (color: OklchColor): string => formatHex(toCulori(color));

/** Converts a hex string to OKLCH. Invalid input yields black. */
export const convertHexToOklch = (hex: string): OklchColor => {
  const parsed = toOklch(hex);
  return parsed ? fromCulori(parsed) : { l: 0, c: 0, h: 0 };
};

/** Lowers chroma until the color is displayable in sRGB. */
export const clampToSrgb = (color: OklchColor): OklchColor => {
  const clamped = fromCulori(clampChroma(toCulori(color), "oklch"));
  return { ...color, l: clamped.l, c: clamped.c, h: clamped.c === 0 ? 0 : color.h };
};

/** Formats a color as a CSS `oklch()` value, including alpha when it is translucent. */
export const formatOklch = (color: OklchColor, precision = 4): string => {
  const alpha = color.a !== undefined && color.a < 1 ? ` / ${Number(color.a.toFixed(4))}` : "";
  return `oklch(${color.l.toFixed(precision)} ${color.c.toFixed(precision)} ${color.h.toFixed(Math.min(precision, 3))}${alpha})`;
};

const RAW_CHANNELS = /^[\d.]+(%|deg)?(\s+[\d.]+(%|deg)?){2}(\s*\/\s*[\d.]+%?)?$/;
const RAW_HSL_CHANNELS = /^[\d.]+(deg)?\s+[\d.]+%\s+[\d.]+%/;

/**
 * Parses any CSS color. Also accepts bare channel lists such as `210 40% 98%`
 * (HSL, used by older shadcn themes) and `0.6 0.1 250` (OKLCH).
 */
export const parseCssColor = (value: string): OklchColor | null => {
  const trimmed = value?.trim();
  if (!trimmed) {
    return null;
  }

  let source = trimmed;
  if (RAW_CHANNELS.test(trimmed)) {
    source = `${RAW_HSL_CHANNELS.test(trimmed) ? "hsl" : "oklch"}(${trimmed})`;
  }

  const parsed = toOklch(source);
  return parsed ? fromCulori(parsed) : null;
};
