import {
  EngineOptions,
  ExportOptions,
  LayoutConfig,
  OklchColor,
  PartialThemeConfig,
  SetColorOptions,
  ShadowConfig,
  ShadowKey,
  ThemeConfig,
  ThemeDefinition,
  ThemeKey,
  ThemeMode,
  ThemeSelectors,
  TypographyConfig,
} from "../types";
import { DEFAULT_THEME_DEFINITION } from "../defaults";
import { clone } from "../utils/clone";
import { readDocumentVariables, upsertStyleElement } from "./dom";
import {
  DEFAULT_SELECTORS,
  createThemeCss,
  exportThemeDefinition,
  resolveThemeForComponent,
} from "./exporters";
import {
  ImportFormat,
  applyLayoutVariables,
  applyShadowVariables,
  applyThemeVariables,
  applyTypographyVariables,
  importThemeDefinition,
} from "./importers";
import { assertThemeDefinition, mergeThemeConfig } from "./schema";

const DEFAULT_STYLE_ID = "convergence-theme-runtime";

type NormalizedEngineOptions = {
  autoApply: boolean;
  strictValidation: boolean;
  selectors: ThemeSelectors;
};

export type ThemeListener = (definition: ThemeDefinition) => void;

const normalizeDefinition = (input: ThemeDefinition | ThemeConfig): ThemeDefinition => {
  if ("themes" in input) {
    return clone(input);
  }

  const definition = clone(DEFAULT_THEME_DEFINITION);
  definition.themes.light = clone(input);
  return definition;
};

export class ConvergenceEngine {
  private definition: ThemeDefinition;
  private readonly options: NormalizedEngineOptions;
  private readonly listeners = new Set<ThemeListener>();

  constructor(initialDefinition: ThemeDefinition | ThemeConfig, options: EngineOptions = {}) {
    this.options = {
      autoApply: options.autoApply ?? true,
      strictValidation: options.strictValidation ?? false,
      selectors: {
        light: options.selectors?.light ?? DEFAULT_SELECTORS.light,
        dark: options.selectors?.dark ?? DEFAULT_SELECTORS.dark,
      },
    };

    this.definition = normalizeDefinition(initialDefinition);
    this.validate(this.definition);

    if (this.options.autoApply) {
      this.applyDefinition();
    }
  }

  private validate(definition: ThemeDefinition) {
    if (this.options.strictValidation) {
      assertThemeDefinition(definition);
    }
  }

  private update(nextDefinition: ThemeDefinition) {
    this.validate(nextDefinition);
    this.definition = clone(nextDefinition);
    if (this.options.autoApply) {
      this.applyDefinition();
    }
    this.listeners.forEach((listener) => listener(this.getDefinition()));
  }

  /** Calls `listener` after every change. Returns a function that stops it. */
  public subscribe(listener: ThemeListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSelectors(): ThemeSelectors {
    return { ...this.options.selectors };
  }

  public getDefinition(): ThemeDefinition {
    return clone(this.definition);
  }

  public getConfig(mode: ThemeMode = "light"): ThemeConfig {
    return clone(this.definition.themes[mode]);
  }

  public getResolvedTheme(mode: ThemeMode = "light", component?: string): ThemeConfig {
    return clone(resolveThemeForComponent(this.definition, mode, component));
  }

  public setDefinition(nextDefinition: ThemeDefinition) {
    this.update(nextDefinition);
  }

  public setTheme(mode: ThemeMode, theme: ThemeConfig) {
    this.update({
      ...this.definition,
      themes: {
        ...this.definition.themes,
        [mode]: theme,
      },
    });
  }

  public setOklch(key: ThemeKey, color: Partial<OklchColor>, options: SetColorOptions = {}) {
    const mode = options.mode ?? "light";
    const component = options.component;

    if (!component) {
      const nextColor = {
        ...this.definition.themes[mode][key],
        ...color,
      };
      this.setTheme(mode, {
        ...this.definition.themes[mode],
        [key]: nextColor,
      });
      return;
    }

    const currentOverride = this.definition.components?.[component]?.[mode]?.[key];
    const baseColor = currentOverride ?? this.definition.themes[mode][key];
    const nextColor = {
      ...baseColor,
      ...color,
    };
    this.setComponentOverride(component, mode, { [key]: nextColor });
  }

  public setTypography(values: Partial<TypographyConfig>) {
    this.update({
      ...this.definition,
      typography: {
        ...this.definition.typography,
        ...values,
      },
    });
  }

  public setLayout(values: Partial<LayoutConfig>) {
    this.update({
      ...this.definition,
      layout: {
        ...this.definition.layout,
        ...values,
      },
    });
  }

  public setShadow(key: ShadowKey, value: ShadowConfig[ShadowKey]) {
    this.update({
      ...this.definition,
      shadows: {
        ...this.definition.shadows,
        [key]: value,
      },
    });
  }

  public setComponentOverride(
    component: string,
    mode: ThemeMode,
    values: PartialThemeConfig,
  ) {
    const currentComponents = this.definition.components ?? {};
    const currentOverride = currentComponents[component] ?? {};
    const nextModeOverride = {
      ...(currentOverride[mode] ?? {}),
      ...values,
    };

    this.update({
      ...this.definition,
      components: {
        ...currentComponents,
        [component]: {
          ...currentOverride,
          [mode]: nextModeOverride,
        },
      },
    });
  }

  /** Removes one token from a component override so it follows the theme again. */
  public clearComponentToken(component: string, mode: ThemeMode, key: ThemeKey) {
    const override = this.definition.components?.[component]?.[mode];
    if (!override?.[key]) {
      return;
    }

    const next = this.getDefinition();
    delete next.components?.[component]?.[mode]?.[key];
    this.update(next);
  }

  public clearComponentOverride(component: string, mode?: ThemeMode) {
    if (!this.definition.components?.[component]) {
      return;
    }

    const nextComponents = { ...this.definition.components };
    if (!mode) {
      delete nextComponents[component];
    } else {
      nextComponents[component] = { ...nextComponents[component] };
      delete nextComponents[component][mode];
      if (Object.keys(nextComponents[component]).length === 0) {
        delete nextComponents[component];
      }
    }

    this.update({
      ...this.definition,
      components: nextComponents,
    });
  }

  public export(format: string, options?: ExportOptions) {
    return exportThemeDefinition(this.definition, format, options);
  }

  public setAutoApply(enabled: boolean) {
    this.options.autoApply = enabled;
  }

  public import(source: string, type: ImportFormat = "css") {
    this.update(importThemeDefinition(source, type, this.definition, this.options.selectors));
    return this.getDefinition();
  }

  public generateCss(options?: ExportOptions) {
    return createThemeCss(this.definition, options, this.options.selectors);
  }

  /** Writes the theme to a `<style>` element. Does nothing on the server. */
  public applyDefinition() {
    if (typeof document !== "undefined") {
      upsertStyleElement(DEFAULT_STYLE_ID, this.generateCss());
    }
  }

  /** Adopts the light and dark theme variables already defined on the page. */
  public syncDefinitionFromDom(): ThemeDefinition {
    if (typeof document === "undefined") {
      return this.getDefinition();
    }

    const { light, dark } = readDocumentVariables(this.options.selectors.dark);
    const { themes, typography, layout, shadows } = this.definition;
    this.update({
      ...this.definition,
      themes: {
        light: applyThemeVariables(themes.light, light),
        dark: applyThemeVariables(themes.dark, dark),
      },
      typography: applyTypographyVariables(typography, light),
      layout: applyLayoutVariables(layout, light),
      shadows: applyShadowVariables(shadows, light),
    });
    return this.getDefinition();
  }

  public syncFromDom(): ThemeConfig {
    return this.syncDefinitionFromDom().themes.light;
  }
}

export const createComponentThemeAttributes = (component: string) => ({
  "data-convergence-component": component,
});

export const resolveThemeOverrides = (
  theme: ThemeConfig,
  overrides?: PartialThemeConfig,
) => mergeThemeConfig(theme, overrides);
