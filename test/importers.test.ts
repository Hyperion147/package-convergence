import { describe, expect, it } from "vitest";
import {
  DEFAULT_THEME_DEFINITION as BASE,
  ThemeDefinition,
  exportThemeDefinition,
  generateTheme,
  importThemeDefinition,
} from "../src/core";

const RED = { l: 0.628, c: 0.258, h: 29.234 };
const expectRed = (color: object | undefined) => {
  for (const [key, value] of Object.entries(RED)) {
    expect(color).toHaveProperty(key, expect.closeTo(value, 2));
  }
};

describe("CSS import", () => {
  it("keeps alpha from stock shadcn dark borders", () => {
    const { themes } = importThemeDefinition(".dark { --border: oklch(1 0 0 / 10%); }");
    expect(themes.dark.border).toEqual({ l: 1, c: 0, h: 0, a: 0.1 });
  });

  it("ignores comments and accepts a missing final semicolon", () => {
    const { themes } = importThemeDefinition(":root { /* --ring: red; */ --primary: red }");
    expectRed(themes.light.primary);
    expect(themes.light.ring).toEqual(BASE.themes.light.ring);
  });

  it("reads bare declarations and nested layers", () => {
    expectRed(importThemeDefinition("--primary: red;").themes.light.primary);
    expectRed(importThemeDefinition("@layer base { :root { --primary: red; } }").themes.light.primary);
  });

  it.each([
    ".dark",
    ":root.dark",
    'html[data-theme="dark"]',
    ".dark, .night",
  ])("reads %s as the dark theme", (selector) => {
    const { themes } = importThemeDefinition(`${selector} { --primary: red; }`);
    expectRed(themes.dark.primary);
    expect(themes.light).toEqual(BASE.themes.light);
  });

  it("reads prefers-color-scheme as the dark theme", () => {
    const css = "@media (prefers-color-scheme: dark) { :root { --primary: red; } }";
    expectRed(importThemeDefinition(css).themes.dark.primary);
  });

  it("does not take tokens from unrelated rules", () => {
    const { themes } = importThemeDefinition(".card { --primary: red; } .dark .card { --ring: red; }");
    expect(themes).toEqual(BASE.themes);
  });

  it("resolves var() references in each mode", () => {
    const { themes } = importThemeDefinition(`
      :root { --brand: 0 100% 50%; --primary: hsl(var(--brand)); --ring: var(--missing, red); }
      .dark { --brand: 120 100% 25%; }
    `);
    expectRed(themes.light.primary);
    expectRed(themes.light.ring);
    expect(themes.dark.primary.h).toBeCloseTo(142.5, 0);
    expect(themes.dark.ring).toEqual(BASE.themes.dark.ring);
  });

  it("falls back to the base for circular references", () => {
    const css = "@theme inline { --font-sans: var(--font-sans); --color-primary: var(--primary); }";
    const imported = importThemeDefinition(css);
    expect(imported.typography).toEqual(BASE.typography);
    expect(imported.themes).toEqual(BASE.themes);
  });
});

describe("round trips", () => {
  const theme: ThemeDefinition = {
    ...BASE,
    themes: generateTheme({ l: 0.55, c: 0.2, h: 262 }),
    typography: { ...BASE.typography, fontSans: '"IBM Plex Sans", sans-serif' },
    components: {
      button: { light: { primary: { l: 0.5, c: 0.1, h: 10 } } },
      'od"d]': { dark: { ring: { l: 0.4, c: 0.1, h: 20, a: 0.5 } } },
    },
  };

  it.each(["css", "tailwind-v4", "shadcn"])("%s export survives re-import", (format) => {
    for (const minify of [false, true]) {
      const css = exportThemeDefinition(theme, format, { minify });
      const imported = importThemeDefinition(css, "css", { ...BASE, components: {} });
      expect(exportThemeDefinition(imported, format, { minify })).toBe(css);
      expect(imported.components).toEqual(theme.components);
    }
  });

  it("detects JSON and reports invalid definitions", () => {
    const json = exportThemeDefinition(theme, "json");
    expect(importThemeDefinition(json, "auto")).toEqual(theme);
    expect(() => importThemeDefinition('{"themes":{}}', "auto")).toThrow(/themes\.light/);
  });
});
