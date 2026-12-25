import {
  ComponentOverrideMap,
  LayoutConfig,
  PartialThemeConfig,
  ShadowConfig,
  ThemeConfig,
  ThemeDefinition,
  ThemeImporter,
  ThemeKey,
  ThemeMode,
  ThemeSelectors,
  TypographyConfig,
} from "../types";
import { DEFAULT_THEME_DEFINITION } from "../defaults";
import { formatOklch, parseCssColor } from "../utils/color";
import { SHADOW_KEYS, THEME_KEYS } from "./constants";
import { assertThemeDefinition } from "./schema";

export type CssVariables = Map<string, string>;

type CssRule = { preludes: string[]; variables: CssVariables };

type RuleTarget = { mode: ThemeMode; component?: string; isTheme?: boolean };

const DECLARATION = /^\s*--([\w-]+)\s*:\s*([\s\S]+?)\s*(?:!important\s*)?$/;
const VAR_REFERENCE = /var\(\s*--([\w-]+)\s*(?:,\s*([^()]*(?:\([^()]*\)[^()]*)*))?\)/g;
const COMPONENT_ATTRIBUTE =
  /\[data-convergence-component=(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)'|([^\]]+))\]/;
const LIGHT_ROOT = /^(?:(?::root|:host|html|body|\*)?(?:\.light|\[data-(?:theme|mode)=["']?light["']?\])?)$/;
const DARK_ROOT = /^(?::root|:host|html|body)?\s*(?:\.dark|\[data-(?:theme|mode)=["']?dark["']?\])$/;
const MAX_REFERENCE_DEPTH = 10;

/** Collects the custom properties of every rule, remembering its enclosing preludes. */
const parseCssRules = (css: string): CssRule[] => {
  const source = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const rules: CssRule[] = [{ preludes: [], variables: new Map() }];
  const stack = [rules[0]];
  let buffer = "";
  let quote = "";
  let parens = 0;

  const flushDeclaration = () => {
    const match = buffer.match(DECLARATION);
    if (match) {
      stack[stack.length - 1].variables.set(match[1], match[2]);
    }
    buffer = "";
  };

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (char === "\\") {
      buffer += char + (source[index + 1] ?? "");
      index += 1;
    } else if (quote) {
      buffer += char;
      if (char === quote) quote = "";
    } else if (char === '"' || char === "'") {
      buffer += char;
      quote = char;
    } else if (char === "{") {
      const parent = stack[stack.length - 1];
      const rule = { preludes: [...parent.preludes, buffer.trim()], variables: new Map() };
      rules.push(rule);
      stack.push(rule);
      buffer = "";
      parens = 0;
    } else if (char === "}") {
      flushDeclaration();
      parens = 0;
      if (stack.length > 1) stack.pop();
    } else if (char === ";" && parens === 0) {
      flushDeclaration();
    } else {
      if (char === "(") parens += 1;
      if (char === ")") parens = Math.max(0, parens - 1);
      buffer += char;
    }
  }
  flushDeclaration();

  return rules.filter((rule) => rule.variables.size > 0);
};

/** Lists the parts of the theme a rule describes. Empty when it is unrelated. */
const classifyRule = (
  preludes: string[],
  selectors: Partial<ThemeSelectors>,
): RuleTarget[] => {
  const atRules = preludes.filter((prelude) => prelude.startsWith("@"));
  const styleRules = preludes.filter((prelude) => !prelude.startsWith("@"));
  const prefersDark = atRules.some((rule) => /prefers-color-scheme\s*:\s*dark/.test(rule));

  if (styleRules.length === 0) {
    const isTheme = atRules.some((rule) => rule.startsWith("@theme"));
    return [{ mode: prefersDark ? "dark" : "light", isTheme }];
  }

  const targets: RuleTarget[] = [];
  for (const part of styleRules[styleRules.length - 1].split(",")) {
    const raw = [...styleRules.slice(0, -1), part.trim().replace(/^&\s*/, "")].join(" ").trim();
    const componentMatch = raw.match(COMPONENT_ATTRIBUTE);
    const root = raw.replace(COMPONENT_ATTRIBUTE, "").replace(/:not\([^)]*\)/g, "").trim();
    const component = componentMatch
      ? (componentMatch[1] ?? componentMatch[2] ?? componentMatch[3]).replace(/\\(.)/g, "$1")
      : undefined;

    if (root === selectors.dark || DARK_ROOT.test(root)) {
      targets.push({ mode: "dark", component });
    } else if (root === selectors.light || LIGHT_ROOT.test(root)) {
      targets.push({ mode: prefersDark ? "dark" : "light", component });
    }
  }
  return targets;
};

/** Expands `var()` references. Returns null when one is missing or circular. */
const resolveValue = (value: string, variables: CssVariables): string | null => {
  let current = value;
  for (let depth = 0; depth < MAX_REFERENCE_DEPTH; depth += 1) {
    if (!current.includes("var(")) {
      return current.trim();
    }
    let missing = false;
    current = current.replace(VAR_REFERENCE, (_match, name: string, fallback?: string) => {
      const replacement = variables.get(name) ?? fallback;
      if (replacement === undefined) missing = true;
      return replacement ?? "";
    });
    if (missing) {
      return null;
    }
  }
  return null;
};

const resolveVariables = (variables: CssVariables): CssVariables => {
  const resolved: CssVariables = new Map();
  variables.forEach((value, name) => {
    const result = resolveValue(value, variables);
    if (result) resolved.set(name, result);
  });
  return resolved;
};

const readThemeColors = (variables: CssVariables): PartialThemeConfig => {
  const colors: PartialThemeConfig = {};
  for (const key of THEME_KEYS) {
    const value = variables.get(key) ?? variables.get(`color-${key}`);
    const parsed = value ? parseCssColor(value) : null;
    if (parsed) colors[key] = parsed;
  }
  return colors;
};

export const applyThemeVariables = (base: ThemeConfig, variables: CssVariables): ThemeConfig => ({
  ...base,
  ...readThemeColors(variables),
});

export const applyTypographyVariables = (
  base: TypographyConfig,
  variables: CssVariables,
): TypographyConfig => ({
  fontSans: variables.get("font-sans") ?? base.fontSans,
  fontSerif: variables.get("font-serif") ?? base.fontSerif,
  fontMono: variables.get("font-mono") ?? base.fontMono,
  letterSpacing: variables.get("letter-spacing") ?? base.letterSpacing,
});

export const applyLayoutVariables = (base: LayoutConfig, variables: CssVariables): LayoutConfig => ({
  radius: variables.get("radius") ?? base.radius,
  borderWidth: variables.get("border-width") ?? base.borderWidth,
  borderStyle: variables.get("border-style") ?? base.borderStyle,
});

export const applyShadowVariables = (base: ShadowConfig, variables: CssVariables): ShadowConfig => {
  const next = { ...base };
  for (const key of SHADOW_KEYS) {
    const value = variables.get(key);
    if (!value) {
      continue;
    }
    if (key === "shadow-color") {
      const parsed = parseCssColor(value);
      if (parsed) next[key] = { ...parsed, a: parsed.a ?? 1 };
    } else {
      next[key] = value;
    }
  }
  return next;
};

const mergeVariables = (...sources: CssVariables[]): CssVariables =>
  new Map(sources.flatMap((source) => Array.from(source)));

export const cssVariablesImporter: ThemeImporter = {
  id: "css-variables",
  label: "CSS Variables",
  import: (source, options = {}) => {
    const base = options.baseDefinition ?? DEFAULT_THEME_DEFINITION;
    const theme: CssVariables = new Map();
    const root: Record<ThemeMode, CssVariables> = { light: new Map(), dark: new Map() };
    const componentVariables = new Map<string, Record<ThemeMode, CssVariables>>();

    for (const rule of parseCssRules(source)) {
      for (const target of classifyRule(rule.preludes, options.selectors ?? {})) {
        let destination = target.isTheme ? theme : root[target.mode];
        if (target.component !== undefined) {
          const entry = componentVariables.get(target.component) ?? {
            light: new Map(),
            dark: new Map(),
          };
          componentVariables.set(target.component, entry);
          destination = entry[target.mode];
        }
        rule.variables.forEach((value, name) => destination.set(name, value));
      }
    }

    // `@theme` maps Tailwind names onto the root variables, so root wins.
    const lightSource = mergeVariables(theme, root.light);
    const darkSource = mergeVariables(lightSource, root.dark);
    const lightVariables = resolveVariables(lightSource);
    const allDarkVariables = resolveVariables(darkSource);
    // Dark inherits from light in CSS. Only take what dark actually changes, so
    // a light-only source leaves the base dark theme alone.
    const darkVariables: CssVariables = new Map(
      Array.from(allDarkVariables).filter(
        ([name, value]) => root.dark.has(name) || lightVariables.get(name) !== value,
      ),
    );

    const themes = {
      light: applyThemeVariables(base.themes.light, lightVariables),
      dark: applyThemeVariables(base.themes.dark, darkVariables),
    };

    const components: ComponentOverrideMap = { ...base.components };
    componentVariables.forEach((entry, name) => {
      const readOwn = (mode: ThemeMode, inherited: CssVariables): PartialThemeConfig => {
        const colors = readThemeColors(resolveVariables(mergeVariables(inherited, entry[mode])));
        return Object.fromEntries(
          Object.entries(colors).filter(([key]) => entry[mode].has(key)),
        );
      };
      const light = readOwn("light", lightSource);
      // The exporter resets light-only overrides to the dark theme value; those
      // resets are not overrides, so leave them out.
      const dark = Object.fromEntries(
        Object.entries(readOwn("dark", darkSource)).filter(
          ([key, color]) => formatOklch(color) !== formatOklch(themes.dark[key as ThemeKey]),
        ),
      );
      components[name] = {
        ...components[name],
        ...(Object.keys(light).length > 0 && { light }),
        ...(Object.keys(dark).length > 0 && { dark }),
      };
    });

    return {
      ...base,
      themes,
      typography: applyTypographyVariables(base.typography, lightVariables),
      layout: applyLayoutVariables(base.layout, lightVariables),
      shadows: applyShadowVariables(base.shadows, lightVariables),
      ...((base.components || componentVariables.size > 0) && { components }),
      metadata: { ...base.metadata, name: base.metadata?.name ?? "Imported theme" },
    };
  },
};

export type ImportFormat = "css" | "json" | "auto";

const detectFormat = (source: string): "css" | "json" =>
  source.trimStart().startsWith("{") ? "json" : "css";

/** Imports CSS variables or theme JSON. Pass "auto" to detect the format. */
export const importThemeDefinition = (
  source: string,
  type: ImportFormat = "css",
  baseDefinition: ThemeDefinition = DEFAULT_THEME_DEFINITION,
  selectors?: Partial<ThemeSelectors>,
): ThemeDefinition => {
  const format = type === "auto" ? detectFormat(source) : type;
  if (format === "json") {
    return assertThemeDefinition(JSON.parse(source) as ThemeDefinition);
  }
  return cssVariablesImporter.import(source, { baseDefinition, selectors });
};
