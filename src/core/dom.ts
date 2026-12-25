import { ThemeMode } from "../types";
import { SHADOW_KEYS, THEME_KEYS } from "./constants";
import type { CssVariables } from "./importers";

const CLASS_SELECTOR = /^(?::root|html)?\.([\w-]+)$/;
const ATTRIBUTE_SELECTOR = /^(?::root|html)?\[([\w-]+)=["']?([^"'\]]+)["']?\]$/;

const SYNCED_VARIABLES = [
  ...THEME_KEYS.flatMap((key) => [key, `color-${key}`]),
  ...SHADOW_KEYS,
  "font-sans",
  "font-serif",
  "font-mono",
  "letter-spacing",
  "radius",
  "border-width",
  "border-style",
];

export interface RootModeController {
  /** The attribute on `<html>` that switches modes. */
  attribute: string;
  get: () => ThemeMode;
  set: (mode: ThemeMode) => void;
}

/**
 * Reads and switches the page's mode through the dark selector. Returns null
 * for selectors that cannot be toggled on `<html>`, such as `.app .dark`.
 */
export const createRootModeController = (darkSelector: string): RootModeController | null => {
  const root = () => document.documentElement;

  const className = darkSelector.match(CLASS_SELECTOR)?.[1];
  if (className) {
    return {
      attribute: "class",
      get: () => (root().classList.contains(className) ? "dark" : "light"),
      set: (mode) => root().classList.toggle(className, mode === "dark"),
    };
  }

  const [, attribute, value] = darkSelector.match(ATTRIBUTE_SELECTOR) ?? [];
  if (attribute) {
    return {
      attribute,
      get: () => (root().getAttribute(attribute) === value ? "dark" : "light"),
      set: (mode) => root().setAttribute(attribute, mode === "dark" ? value : "light"),
    };
  }

  return null;
};

const readRootVariables = (): CssVariables => {
  const computed = getComputedStyle(document.documentElement);
  const variables: CssVariables = new Map();
  for (const name of SYNCED_VARIABLES) {
    const value = computed.getPropertyValue(`--${name}`).trim();
    if (value) variables.set(name, value);
  }
  return variables;
};

const isSameTheme = (first: CssVariables, second: CssVariables) =>
  THEME_KEYS.every((key) =>
    [key, `color-${key}`].every((name) => first.get(name) === second.get(name)),
  );

/**
 * Reads the page's theme variables in both modes. The mode is switched and
 * restored synchronously with transitions off, so nothing is painted. `dark`
 * is empty when the page does not define a separate dark theme.
 */
export const readDocumentVariables = (
  darkSelector: string,
): Record<ThemeMode, CssVariables> => {
  const controller = createRootModeController(darkSelector);
  if (!controller) {
    return { light: readRootVariables(), dark: new Map() };
  }

  const root = document.documentElement;
  const original = root.getAttribute(controller.attribute);
  const freeze = document.createElement("style");
  freeze.textContent = "*,*::before,*::after{transition:none!important}";
  document.head.appendChild(freeze);

  try {
    controller.set("light");
    const light = readRootVariables();
    controller.set("dark");
    const dark = readRootVariables();
    return { light, dark: isSameTheme(light, dark) ? new Map() : dark };
  } finally {
    if (original === null) {
      root.removeAttribute(controller.attribute);
    } else {
      root.setAttribute(controller.attribute, original);
    }
    // Flush the restored styles before transitions are allowed again.
    void getComputedStyle(root).color;
    freeze.remove();
  }
};

/** Creates or updates a `<style>` element in the document head. */
export const upsertStyleElement = (id: string, css: string) => {
  let element = document.getElementById(id);
  if (!element) {
    element = document.createElement("style");
    element.id = id;
    document.head.appendChild(element);
  }
  if (element.textContent !== css) {
    element.textContent = css;
  }
};
