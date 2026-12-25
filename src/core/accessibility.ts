import { AccessibilityReport, OklchColor, ThemeConfig, ThemePairContrastResult } from "../types";
import { RgbChannels, clampToSrgb, convertOklchToRgb } from "../utils/color";
import { CONTRAST_PAIRS } from "./constants";

export const AA_CONTRAST = 4.5;
export const AAA_CONTRAST = 7;

const WHITE: OklchColor = { l: 1, c: 0, h: 0 };
const BLACK: OklchColor = { l: 0, c: 0, h: 0 };
const LIGHTNESS_STEP = 0.005;

const channelToLinear = (channel: number): number =>
  channel <= 0.04045 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);

const relativeLuminance = ({ r, g, b }: RgbChannels): number =>
  0.2126 * channelToLinear(r) + 0.7152 * channelToLinear(g) + 0.0722 * channelToLinear(b);

const composite = (color: OklchColor, backdrop: RgbChannels): RgbChannels => {
  const top = convertOklchToRgb(color);
  const alpha = color.a ?? 1;
  const mix = (over: number, under: number) => over * alpha + under * (1 - alpha);
  return {
    r: mix(top.r, backdrop.r),
    g: mix(top.g, backdrop.g),
    b: mix(top.b, backdrop.b),
  };
};

/**
 * WCAG 2 contrast ratio. Translucent colors are composited first: the
 * foreground over the background, and the background over `backdrop`.
 */
export const getContrastRatio = (
  foreground: OklchColor,
  background: OklchColor,
  backdrop: OklchColor = WHITE,
): number => {
  const surface = composite(background, convertOklchToRgb(backdrop));
  const fg = relativeLuminance(composite(foreground, surface));
  const bg = relativeLuminance(surface);
  return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
};

/**
 * Returns the foreground color closest in lightness to the original that
 * reaches `target` contrast, keeping its hue. If no lightness reaches the
 * target, returns whichever of black or white contrasts most.
 */
export const ensureContrast = (
  foreground: OklchColor,
  background: OklchColor,
  target = AA_CONTRAST,
  backdrop?: OklchColor,
): OklchColor => {
  const ratioOf = (color: OklchColor) => getContrastRatio(color, background, backdrop);
  if (ratioOf(foreground) >= target) {
    return foreground;
  }

  const opaque: OklchColor = { l: foreground.l, c: foreground.c, h: foreground.h };
  for (let offset = 0; offset <= 1; offset += LIGHTNESS_STEP) {
    for (const l of [opaque.l - offset, opaque.l + offset]) {
      if (l < 0 || l > 1) {
        continue;
      }
      const candidate = clampToSrgb({ ...opaque, l: Number(l.toFixed(4)) });
      candidate.c = Number(candidate.c.toFixed(4));
      if (ratioOf(candidate) >= target) {
        return candidate;
      }
    }
  }

  return ratioOf(WHITE) >= ratioOf(BLACK) ? { ...WHITE } : { ...BLACK };
};

/** Adjusts only the failing foreground tokens so every checked pair reaches `target`. */
export const fixThemeContrast = (theme: ThemeConfig, target = AA_CONTRAST): ThemeConfig => {
  const next = { ...theme };
  for (const [backgroundKey, foregroundKey] of CONTRAST_PAIRS) {
    next[foregroundKey] = ensureContrast(
      next[foregroundKey],
      next[backgroundKey],
      target,
      next.background,
    );
  }
  return next;
};

export const scoreThemeAccessibility = (theme: ThemeConfig): AccessibilityReport => {
  const pairs: ThemePairContrastResult[] = CONTRAST_PAIRS.map(([backgroundKey, foregroundKey]) => {
    const ratio = getContrastRatio(theme[foregroundKey], theme[backgroundKey], theme.background);
    return {
      pair: `${foregroundKey} on ${backgroundKey}`,
      ratio,
      passesAA: ratio >= AA_CONTRAST,
      passesAAA: ratio >= AAA_CONTRAST,
    };
  });
  const passingPairs = pairs.filter((pair) => pair.passesAA).length;

  return {
    overallScore: Math.round((passingPairs / pairs.length) * 100),
    passingPairs,
    failingPairs: pairs.length - passingPairs,
    minimumContrast: Math.min(...pairs.map((pair) => pair.ratio)),
    pairs,
  };
};
