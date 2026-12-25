import {
  COLD_SHADOWS,
  COLD_THEME,
  DARK_THEME,
  LIGHT_SHADOWS,
  LIGHT_THEME,
  VERDANT_SHADOWS,
  VERDANT_THEME,
  WARM_SHADOWS,
  WARM_THEME,
  createShadows,
} from "./defaults";
import { OklchColor, ShadowConfig, ThemeBundle, ThemeConfig } from "./types";

export interface ThemePreset {
  id: string;
  name: string;
  description: string;
  themes: ThemeBundle;
  shadows: ShadowConfig;
}

/** Lightness, chroma, hue. */
type Lch = [l: number, c: number, h: number];

interface Palette {
  /** Page background. */
  canvas: Lch;
  /** Cards and popovers. */
  surface: Lch;
  /** Secondary and muted fills. */
  subtle: Lch;
  line: Lch;
  ink: Lch;
  inkMuted: Lch;
  primary: Lch;
  onPrimary: Lch;
  accent: Lch;
  onAccent: Lch;
  charts: [Lch, Lch, Lch, Lch, Lch];
}

const toColor = ([l, c, h]: Lch): OklchColor => ({ l, c, h });

const createTheme = (mode: "light" | "dark", palette: Palette): ThemeConfig => {
  const canvas = toColor(palette.canvas);
  const surface = toColor(palette.surface);
  const subtle = toColor(palette.subtle);
  const line = toColor(palette.line);
  const ink = toColor(palette.ink);
  const primary = toColor(palette.primary);
  const onPrimary = toColor(palette.onPrimary);
  const accent = toColor(palette.accent);
  const onAccent = toColor(palette.onAccent);
  const [chart1, chart2, chart3, chart4, chart5] = palette.charts.map(toColor);

  return {
    background: canvas,
    foreground: ink,
    card: surface,
    "card-foreground": ink,
    popover: surface,
    "popover-foreground": ink,
    primary,
    "primary-foreground": onPrimary,
    secondary: subtle,
    "secondary-foreground": ink,
    muted: subtle,
    "muted-foreground": toColor(palette.inkMuted),
    accent,
    "accent-foreground": onAccent,
    destructive: mode === "light" ? { l: 0.53, c: 0.2, h: 27 } : { l: 0.68, c: 0.18, h: 24 },
    "destructive-foreground": mode === "light" ? { l: 0.99, c: 0, h: 0 } : { l: 0.16, c: 0.03, h: 24 },
    border: line,
    input: line,
    ring: primary,
    "chart-1": chart1,
    "chart-2": chart2,
    "chart-3": chart3,
    "chart-4": chart4,
    "chart-5": chart5,
    sidebar: subtle,
    "sidebar-foreground": ink,
    "sidebar-primary": primary,
    "sidebar-primary-foreground": onPrimary,
    "sidebar-accent": accent,
    "sidebar-accent-foreground": onAccent,
    "sidebar-border": line,
    "sidebar-ring": primary,
  };
};

const COLD_LIGHT = createTheme("light", {
  canvas: [0.975, 0.01, 230],
  surface: [0.995, 0.003, 230],
  subtle: [0.94, 0.02, 235],
  line: [0.87, 0.03, 240],
  ink: [0.26, 0.07, 260],
  inkMuted: [0.46, 0.06, 255],
  primary: [0.48, 0.12, 252],
  onPrimary: [0.985, 0.006, 230],
  accent: [0.87, 0.055, 222],
  onAccent: [0.27, 0.07, 258],
  charts: [[0.52, 0.12, 250], [0.66, 0.1, 222], [0.4, 0.1, 262], [0.74, 0.13, 80], [0.58, 0.14, 320]],
});

const WARM_DARK = createTheme("dark", {
  canvas: [0.19, 0.022, 30],
  surface: [0.23, 0.028, 30],
  subtle: [0.28, 0.034, 30],
  line: [0.35, 0.042, 30],
  ink: [0.94, 0.025, 65],
  inkMuted: [0.75, 0.04, 50],
  primary: [0.71, 0.14, 25],
  onPrimary: [0.18, 0.04, 25],
  accent: [0.39, 0.075, 28],
  onAccent: [0.95, 0.025, 65],
  charts: [[0.7, 0.15, 25], [0.8, 0.1, 60], [0.6, 0.13, 10], [0.86, 0.08, 85], [0.52, 0.12, 35]],
});

const VERDANT_DARK = createTheme("dark", {
  canvas: [0.18, 0.02, 160],
  surface: [0.22, 0.025, 160],
  subtle: [0.27, 0.03, 158],
  line: [0.34, 0.035, 158],
  ink: [0.95, 0.018, 145],
  inkMuted: [0.75, 0.035, 150],
  primary: [0.75, 0.14, 152],
  onPrimary: [0.18, 0.04, 158],
  accent: [0.37, 0.06, 150],
  onAccent: [0.95, 0.025, 145],
  charts: [[0.75, 0.14, 152], [0.7, 0.1, 178], [0.82, 0.13, 125], [0.8, 0.11, 95], [0.58, 0.09, 200]],
});

/** Presets with matching light and dark themes. */
export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "default",
    name: "Default",
    description: "Neutral black and white",
    themes: { light: LIGHT_THEME, dark: DARK_THEME },
    shadows: LIGHT_SHADOWS,
  },
  {
    id: "cold",
    name: "Cold",
    description: "Glacier blue over deep navy",
    themes: { light: COLD_LIGHT, dark: COLD_THEME },
    shadows: COLD_SHADOWS,
  },
  {
    id: "warm",
    name: "Warm",
    description: "Peach and baked terracotta",
    themes: { light: WARM_THEME, dark: WARM_DARK },
    shadows: WARM_SHADOWS,
  },
  {
    id: "verdant",
    name: "Verdant",
    description: "Fresh leaf and forest floor",
    themes: { light: VERDANT_THEME, dark: VERDANT_DARK },
    shadows: VERDANT_SHADOWS,
  },
  {
    id: "tidepool",
    name: "Tidepool",
    description: "Deep teal against wet sand",
    themes: {
      light: createTheme("light", {
        canvas: [0.98, 0.01, 85],
        surface: [0.995, 0.004, 85],
        subtle: [0.945, 0.016, 90],
        line: [0.875, 0.022, 95],
        ink: [0.25, 0.035, 205],
        inkMuted: [0.46, 0.035, 200],
        primary: [0.45, 0.075, 200],
        onPrimary: [0.985, 0.01, 85],
        accent: [0.86, 0.065, 72],
        onAccent: [0.3, 0.05, 60],
        charts: [[0.5, 0.08, 200], [0.72, 0.12, 62], [0.62, 0.09, 165], [0.42, 0.06, 230], [0.64, 0.13, 38]],
      }),
      dark: createTheme("dark", {
        canvas: [0.18, 0.024, 210],
        surface: [0.22, 0.03, 208],
        subtle: [0.27, 0.034, 206],
        line: [0.34, 0.038, 204],
        ink: [0.94, 0.016, 85],
        inkMuted: [0.75, 0.03, 190],
        primary: [0.77, 0.105, 190],
        onPrimary: [0.18, 0.03, 205],
        accent: [0.4, 0.055, 65],
        onAccent: [0.94, 0.035, 82],
        charts: [[0.77, 0.105, 190], [0.82, 0.1, 78], [0.68, 0.1, 160], [0.64, 0.09, 235], [0.72, 0.13, 42]],
      }),
    },
    shadows: createShadows({ l: 0.25, c: 0.04, h: 205, a: 1 }),
  },
  {
    id: "afterglow",
    name: "Afterglow",
    description: "Burnt orange on cloud white",
    themes: {
      light: createTheme("light", {
        canvas: [0.982, 0.004, 80],
        surface: [1, 0, 0],
        subtle: [0.952, 0.007, 75],
        line: [0.89, 0.01, 70],
        ink: [0.22, 0.012, 50],
        inkMuted: [0.48, 0.018, 55],
        primary: [0.56, 0.165, 41],
        onPrimary: [0.995, 0.003, 80],
        accent: [0.92, 0.05, 62],
        onAccent: [0.36, 0.09, 42],
        charts: [[0.64, 0.19, 41], [0.78, 0.15, 75], [0.5, 0.15, 20], [0.42, 0.05, 260], [0.6, 0.07, 215]],
      }),
      dark: createTheme("dark", {
        canvas: [0.17, 0.007, 50],
        surface: [0.21, 0.009, 50],
        subtle: [0.26, 0.012, 50],
        line: [0.33, 0.015, 50],
        ink: [0.95, 0.008, 75],
        inkMuted: [0.74, 0.018, 65],
        primary: [0.73, 0.17, 50],
        onPrimary: [0.18, 0.035, 45],
        accent: [0.36, 0.07, 45],
        onAccent: [0.93, 0.05, 70],
        charts: [[0.73, 0.17, 50], [0.84, 0.14, 82], [0.64, 0.18, 26], [0.66, 0.07, 260], [0.74, 0.08, 205]],
      }),
    },
    shadows: createShadows({ l: 0.25, c: 0.03, h: 50, a: 1 }),
  },
  {
    id: "flat-white",
    name: "Flat White",
    description: "Espresso, cocoa, and steamed milk",
    themes: {
      light: createTheme("light", {
        canvas: [0.97, 0.013, 75],
        surface: [0.992, 0.006, 80],
        subtle: [0.93, 0.021, 72],
        line: [0.86, 0.03, 68],
        ink: [0.27, 0.03, 48],
        inkMuted: [0.47, 0.038, 52],
        primary: [0.42, 0.06, 45],
        onPrimary: [0.98, 0.012, 80],
        accent: [0.84, 0.052, 65],
        onAccent: [0.29, 0.04, 46],
        charts: [[0.48, 0.07, 45], [0.68, 0.09, 62], [0.56, 0.06, 125], [0.8, 0.08, 82], [0.5, 0.09, 22]],
      }),
      dark: createTheme("dark", {
        canvas: [0.2, 0.014, 50],
        surface: [0.24, 0.018, 50],
        subtle: [0.29, 0.022, 50],
        line: [0.36, 0.026, 52],
        ink: [0.93, 0.02, 78],
        inkMuted: [0.75, 0.032, 68],
        primary: [0.79, 0.068, 66],
        onPrimary: [0.23, 0.03, 48],
        accent: [0.41, 0.045, 50],
        onAccent: [0.94, 0.025, 76],
        charts: [[0.79, 0.068, 66], [0.62, 0.085, 48], [0.72, 0.07, 122], [0.87, 0.07, 88], [0.64, 0.1, 25]],
      }),
    },
    shadows: createShadows({ l: 0.28, c: 0.04, h: 50, a: 1 }),
  },
  {
    id: "velvet-rose",
    name: "Velvet Rose",
    description: "Dusty rose with plum shadows",
    themes: {
      light: createTheme("light", {
        canvas: [0.978, 0.009, 20],
        surface: [0.995, 0.003, 20],
        subtle: [0.945, 0.016, 5],
        line: [0.88, 0.024, 360],
        ink: [0.27, 0.05, 335],
        inkMuted: [0.48, 0.045, 340],
        primary: [0.52, 0.135, 5],
        onPrimary: [0.99, 0.005, 20],
        accent: [0.88, 0.05, 330],
        onAccent: [0.33, 0.085, 330],
        charts: [[0.6, 0.15, 5], [0.48, 0.11, 325], [0.76, 0.1, 40], [0.62, 0.07, 200], [0.78, 0.1, 80]],
      }),
      dark: createTheme("dark", {
        canvas: [0.19, 0.026, 325],
        surface: [0.23, 0.033, 325],
        subtle: [0.28, 0.038, 327],
        line: [0.35, 0.043, 330],
        ink: [0.94, 0.015, 10],
        inkMuted: [0.76, 0.035, 345],
        primary: [0.78, 0.105, 8],
        onPrimary: [0.22, 0.05, 345],
        accent: [0.39, 0.075, 325],
        onAccent: [0.94, 0.03, 340],
        charts: [[0.78, 0.105, 8], [0.72, 0.11, 315], [0.83, 0.09, 50], [0.72, 0.07, 205], [0.86, 0.09, 85]],
      }),
    },
    shadows: createShadows({ l: 0.25, c: 0.06, h: 335, a: 1 }),
  },
  {
    id: "wisteria",
    name: "Wisteria",
    description: "Hazy violet at blue hour",
    themes: {
      light: createTheme("light", {
        canvas: [0.98, 0.008, 300],
        surface: [0.996, 0.002, 300],
        subtle: [0.948, 0.017, 298],
        line: [0.885, 0.028, 296],
        ink: [0.27, 0.06, 288],
        inkMuted: [0.48, 0.055, 290],
        primary: [0.51, 0.165, 293],
        onPrimary: [0.99, 0.005, 300],
        accent: [0.89, 0.05, 270],
        onAccent: [0.33, 0.1, 280],
        charts: [[0.56, 0.17, 293], [0.65, 0.12, 262], [0.68, 0.14, 335], [0.7, 0.09, 200], [0.79, 0.11, 85]],
      }),
      dark: createTheme("dark", {
        canvas: [0.185, 0.03, 288],
        surface: [0.225, 0.037, 288],
        subtle: [0.275, 0.044, 288],
        line: [0.345, 0.05, 288],
        ink: [0.945, 0.014, 298],
        inkMuted: [0.755, 0.042, 293],
        primary: [0.765, 0.12, 298],
        onPrimary: [0.21, 0.06, 288],
        accent: [0.4, 0.085, 272],
        onAccent: [0.945, 0.025, 280],
        charts: [[0.765, 0.12, 298], [0.72, 0.11, 262], [0.78, 0.12, 338], [0.79, 0.08, 200], [0.86, 0.1, 88]],
      }),
    },
    shadows: createShadows({ l: 0.25, c: 0.07, h: 288, a: 1 }),
  },
  {
    id: "voltage",
    name: "Voltage",
    description: "Graphite with a jolt of lime",
    themes: {
      light: createTheme("light", {
        canvas: [0.982, 0.003, 125],
        surface: [1, 0, 0],
        subtle: [0.95, 0.006, 125],
        line: [0.885, 0.009, 125],
        ink: [0.2, 0.008, 140],
        inkMuted: [0.47, 0.014, 135],
        primary: [0.24, 0.012, 140],
        onPrimary: [0.91, 0.19, 122],
        accent: [0.91, 0.19, 122],
        onAccent: [0.24, 0.045, 130],
        charts: [[0.68, 0.17, 128], [0.3, 0.012, 140], [0.62, 0.12, 235], [0.72, 0.16, 60], [0.55, 0.19, 300]],
      }),
      dark: createTheme("dark", {
        canvas: [0.155, 0.005, 140],
        surface: [0.195, 0.007, 140],
        subtle: [0.245, 0.009, 140],
        line: [0.315, 0.012, 138],
        ink: [0.96, 0.006, 125],
        inkMuted: [0.735, 0.014, 130],
        primary: [0.9, 0.2, 122],
        onPrimary: [0.19, 0.04, 130],
        accent: [0.35, 0.06, 128],
        onAccent: [0.94, 0.1, 122],
        charts: [[0.9, 0.2, 122], [0.76, 0.13, 220], [0.79, 0.15, 68], [0.7, 0.16, 305], [0.72, 0.17, 15]],
      }),
    },
    shadows: createShadows({ l: 0.15, c: 0.01, h: 140, a: 1 }),
  },
];
