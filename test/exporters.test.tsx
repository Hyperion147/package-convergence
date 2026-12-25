import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  ConvergenceThemeStyle,
  DEFAULT_THEME_DEFINITION as BASE,
  THEME_KEYS,
  ThemeDefinition,
  createThemeCss,
  exportThemeDefinition,
  validateThemeDefinition,
} from "../src/core";

describe("CSS export", () => {
  it("honours comment and theme-inline options", () => {
    expect(exportThemeDefinition(BASE, "css")).not.toContain("/*");
    expect(exportThemeDefinition(BASE, "css", { includeComments: true })).toMatch(/^\/\* Convergence/);
    expect(exportThemeDefinition(BASE, "tailwind-v4")).toContain("@theme inline {");
    expect(
      exportThemeDefinition(BASE, "tailwind-v4", { includeThemeInline: false }),
    ).not.toContain("@theme");
  });

  it("stops light component overrides leaking into dark mode", () => {
    const css = createThemeCss({
      ...BASE,
      components: { button: { light: { ring: { l: 0.5, c: 0.1, h: 10 } } } },
    });
    expect(css).toContain(
      '.dark [data-convergence-component="button"] {\n  --ring: oklch(0.8000 0.0000 0.000);\n}',
    );
  });

  it("cannot be used to break out of the style element", () => {
    const attack = "</style><script>alert(1)</script>";
    const definition: ThemeDefinition = {
      ...BASE,
      layout: { ...BASE.layout, radius: `1px;} body{display:none}${attack}` },
      components: { [`x"]${attack}`]: { light: { ring: { l: 0, c: 0, h: 0 } } } },
      metadata: { name: `*/${attack}` },
    };
    const html = renderToStaticMarkup(<ConvergenceThemeStyle definition={definition} />);
    expect(html.match(/</g)).toHaveLength(2);
    expect(html).not.toContain("body{");
    expect(createThemeCss(definition, { includeComments: true }).match(/\*\//g)).toHaveLength(1);
  });
});

it("exports a shadcn registry item", () => {
  const item = JSON.parse(exportThemeDefinition(BASE, "shadcn-registry"));
  expect(item).toMatchObject({ name: "convergence-2-0-default", type: "registry:theme" });
  expect(Object.keys(item.cssVars.dark)).toEqual(THEME_KEYS);
  expect(item.cssVars.light.radius).toBe("0.75rem");
});

it("exports design tokens", () => {
  const tokens = JSON.parse(exportThemeDefinition(BASE, "design-tokens"));
  expect(tokens.color.light.card.$value).toEqual({
    colorSpace: "oklch",
    components: [1, 0, 0],
    alpha: 1,
    hex: "#ffffff",
  });
  expect(tokens.radius.$value).toEqual({ value: 0.75, unit: "rem" });
  expect(tokens.font.serif.$value).toContain("Times New Roman");
});

it("validates definitions", () => {
  expect(validateThemeDefinition(BASE)).toMatchObject({ valid: true, issues: [] });
  expect(validateThemeDefinition(null as never).valid).toBe(false);

  const broken = structuredClone(BASE) as any;
  broken.themes.dark.ring = { l: "x", c: 0, h: 0 };
  broken.components = { button: null, card: { light: { nope: {} } } };
  const result = validateThemeDefinition(broken);
  expect(result.issues.map(({ path, severity }) => [path, severity])).toEqual([
    ["themes.dark.ring.l", "error"],
    ["components.card.light.nope", "warning"],
  ]);
});
