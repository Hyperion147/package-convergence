import {
  ComponentThemeOverride,
  ExportOptions,
  LayoutConfig,
  PartialThemeConfig,
  ShadowConfig,
  ThemeConfig,
  ThemeDefinition,
  ThemeExporter,
  ThemeKey,
  ThemeMode,
  ThemeSelectors,
  TypographyConfig,
} from "../types";
import { convertOklchToHex, formatOklch } from "../utils/color";
import { SHADOW_KEYS, THEME_KEYS } from "./constants";
import { mergeThemeConfig } from "./schema";

export const DEFAULT_SELECTORS: ThemeSelectors = {
  light: ":root",
  dark: ".dark",
};

/** `[name, value]` pairs, without the leading `--`. */
type Variables = Array<[name: string, value: string]>;

/** Theme files can come from users, so stop values from ending their declaration or the style tag. */
const sanitizeValue = (value: string) => value.replace(/[{};<]/g, "");

const quoteAttribute = (value: string) =>
  `"${value.replace(/["\\]/g, "\\$&").replace(/[\n\r\f<]/g, "")}"`;

const block = (selector: string, variables: Variables, minify = false) => {
  const lines = variables.map(([name, value]) => `--${name}: ${sanitizeValue(value)};`);
  return minify
    ? `${selector}{${lines.join("")}}`
    : `${selector} {\n${lines.map((line) => `  ${line}`).join("\n")}\n}`;
};

const joinBlocks = (blocks: string[], minify = false) => blocks.join(minify ? "" : "\n\n");

const colorVariables = (theme: PartialThemeConfig): Variables =>
  THEME_KEYS.flatMap((key) => {
    const color = theme[key];
    return color ? [[key, formatOklch(color)] as [string, string]] : [];
  });

const typographyVariables = (typography: TypographyConfig): Variables => [
  ["font-sans", typography.fontSans],
  ["font-serif", typography.fontSerif],
  ["font-mono", typography.fontMono],
  ["letter-spacing", typography.letterSpacing],
];

const layoutVariables = (layout: LayoutConfig): Variables => [
  ["radius", layout.radius],
  ["border-width", layout.borderWidth],
  ["border-style", layout.borderStyle],
];

const shadowVariables = (shadows: ShadowConfig): Variables =>
  SHADOW_KEYS.map((key) => [
    key,
    key === "shadow-color" ? formatOklch(shadows[key]) : shadows[key],
  ]);

const THEME_INLINE_VARIABLES: Variables = [
  ...THEME_KEYS.map((key): [string, string] => [`color-${key}`, `var(--${key})`]),
  ["font-sans", "var(--font-sans)"],
  ["font-serif", "var(--font-serif)"],
  ["font-mono", "var(--font-mono)"],
  ["radius-sm", "calc(var(--radius) - 4px)"],
  ["radius-md", "calc(var(--radius) - 2px)"],
  ["radius-lg", "var(--radius)"],
  ["radius-xl", "calc(var(--radius) + 4px)"],
  ...SHADOW_KEYS.map((key): [string, string] => [key, `var(--${key})`]),
];

/**
 * A light override would otherwise leak into dark mode, because it is set on
 * the component itself. Reset those tokens to the dark theme's own values.
 */
const resolveDarkOverride = (
  override: ComponentThemeOverride,
  darkTheme: ThemeConfig,
): PartialThemeConfig => {
  const resets: PartialThemeConfig = {};
  for (const key of Object.keys(override.light ?? {}) as ThemeKey[]) {
    resets[key] = darkTheme[key];
  }
  return { ...resets, ...override.dark };
};

export const createThemeCss = (
  definition: ThemeDefinition,
  options: ExportOptions = {},
  selectors: ThemeSelectors = DEFAULT_SELECTORS,
): string => {
  const { minify, includeComments } = options;
  const blocks: string[] = [];

  if (includeComments) {
    const { name = "Convergence theme", version } = definition.metadata ?? {};
    const title = [name, version].filter(Boolean).join(" ");
    blocks.push(`/* ${title.replace(/\*\/|</g, "")} */`);
  }

  blocks.push(
    block(
      selectors.light,
      [
        ...colorVariables(definition.themes.light),
        ...typographyVariables(definition.typography),
        ...layoutVariables(definition.layout),
        ...shadowVariables(definition.shadows),
      ],
      minify,
    ),
    block(selectors.dark, colorVariables(definition.themes.dark), minify),
  );

  for (const [name, override] of Object.entries(definition.components ?? {})) {
    const attribute = `[data-convergence-component=${quoteAttribute(name)}]`;
    const light = colorVariables(override.light ?? {});
    const dark = colorVariables(resolveDarkOverride(override, definition.themes.dark));
    if (light.length > 0) blocks.push(block(attribute, light, minify));
    if (dark.length > 0) blocks.push(block(`${selectors.dark} ${attribute}`, dark, minify));
  }

  return joinBlocks(blocks, minify);
};

export const cssVariablesExporter: ThemeExporter = {
  id: "css",
  label: "CSS Variables",
  export: (definition, options) => createThemeCss(definition, options),
};

export const tailwindV4Exporter: ThemeExporter = {
  id: "tailwind-v4",
  label: "Tailwind v4",
  export: (definition, options = {}) => {
    const blocks = [createThemeCss(definition, options)];
    if (options.includeThemeInline ?? true) {
      blocks.push(block("@theme inline", THEME_INLINE_VARIABLES, options.minify));
    }
    return joinBlocks(blocks, options.minify);
  },
};

const stringify = (value: unknown, options: ExportOptions = {}) =>
  JSON.stringify(value, null, options.minify ? 0 : 2);

export const jsonExporter: ThemeExporter = {
  id: "json",
  label: "Theme JSON",
  export: stringify,
};

export const shadcnExporter: ThemeExporter = {
  id: "shadcn",
  label: "shadcn/ui CSS Variables",
  export: (definition, options) => createThemeCss(definition, options),
};

const slugify = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** A `registry:theme` item, installable with `npx shadcn add ./theme.json`. */
export const shadcnRegistryExporter: ThemeExporter = {
  id: "shadcn-registry",
  label: "shadcn registry item",
  export: (definition, options) => {
    const name = definition.metadata?.name ?? "Convergence theme";
    return stringify(
      {
        $schema: "https://ui.shadcn.com/schema/registry-item.json",
        name: slugify(name) || "convergence-theme",
        type: "registry:theme",
        title: name,
        ...(definition.metadata?.description && { description: definition.metadata.description }),
        cssVars: {
          theme: Object.fromEntries(typographyVariables(definition.typography)),
          light: Object.fromEntries([
            ...colorVariables(definition.themes.light),
            ...layoutVariables(definition.layout),
            ...shadowVariables(definition.shadows),
          ]),
          dark: Object.fromEntries(colorVariables(definition.themes.dark)),
        },
      },
      options,
    );
  },
};

const dimensionToken = (value: string) => {
  const match = value.trim().match(/^(-?[\d.]+)(px|rem)$/);
  return match
    ? { $type: "dimension", $value: { value: Number(match[1]), unit: match[2] } }
    : undefined;
};

const fontToken = (value: string) => ({
  $type: "fontFamily",
  $value: value.split(",").map((family) => family.trim().replace(/^["']|["']$/g, "")),
});

const colorTokens = (theme: ThemeConfig) =>
  Object.fromEntries(
    THEME_KEYS.map((key) => {
      const color = theme[key];
      return [
        key,
        {
          $type: "color",
          $value: {
            colorSpace: "oklch",
            components: [color.l, color.c, color.h],
            alpha: color.a ?? 1,
            hex: convertOklchToHex(color),
          },
        },
      ];
    }),
  );

/** Design Tokens Community Group format. Shadows and component overrides are not included. */
export const designTokensExporter: ThemeExporter = {
  id: "design-tokens",
  label: "Design Tokens (DTCG)",
  export: (definition, options) =>
    stringify(
      {
        color: {
          light: colorTokens(definition.themes.light),
          dark: colorTokens(definition.themes.dark),
        },
        font: {
          sans: fontToken(definition.typography.fontSans),
          serif: fontToken(definition.typography.fontSerif),
          mono: fontToken(definition.typography.fontMono),
        },
        // Values in units the format does not support, such as em, are omitted.
        "letter-spacing": dimensionToken(definition.typography.letterSpacing),
        radius: dimensionToken(definition.layout.radius),
        "border-width": dimensionToken(definition.layout.borderWidth),
      },
      options,
    ),
};

export class ExportRegistry {
  private exporters = new Map<string, ThemeExporter>();

  constructor(exporters: ThemeExporter[] = []) {
    exporters.forEach((exporter) => this.register(exporter));
  }

  register(exporter: ThemeExporter) {
    this.exporters.set(exporter.id, exporter);
    return this;
  }

  get(id: string) {
    return this.exporters.get(id);
  }

  list() {
    return Array.from(this.exporters.values());
  }

  export(id: string, definition: ThemeDefinition, options?: ExportOptions) {
    const exporter = this.exporters.get(id);
    if (!exporter) {
      throw new Error(`Unknown Convergence exporter "${id}".`);
    }
    return exporter.export(definition, options);
  }
}

export const defaultExportRegistry = new ExportRegistry([
  tailwindV4Exporter,
  cssVariablesExporter,
  shadcnExporter,
  shadcnRegistryExporter,
  designTokensExporter,
  jsonExporter,
]);

export const exportThemeDefinition = (
  definition: ThemeDefinition,
  format: string,
  options?: ExportOptions,
) => defaultExportRegistry.export(format, definition, options);

export const resolveThemeForComponent = (
  definition: ThemeDefinition,
  mode: ThemeMode,
  component?: string,
): ThemeConfig =>
  mergeThemeConfig(
    definition.themes[mode],
    component ? definition.components?.[component]?.[mode] : undefined,
  );
