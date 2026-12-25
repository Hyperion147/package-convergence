// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConvergenceEngine, DEFAULT_THEME_DEFINITION as BASE, LIGHT_THEME } from "../src/core";

const RED = { l: 0.6, c: 0.2, h: 30 };
const createEngine = (options = {}) => new ConvergenceEngine(BASE, { autoApply: false, ...options });

beforeEach(() => {
  document.head.innerHTML = "";
  document.documentElement.removeAttribute("class");
  document.documentElement.removeAttribute("data-theme");
});

describe("state", () => {
  it("never shares references with callers", () => {
    const input = structuredClone(LIGHT_THEME);
    const engine = new ConvergenceEngine(input, { autoApply: false });
    input.primary.l = 0.123;
    engine.getConfig().primary.l = 0.123;
    engine.getResolvedTheme().primary.l = 0.123;
    expect(engine.getConfig().primary).toEqual(LIGHT_THEME.primary);
  });

  it("notifies subscribers until they unsubscribe", () => {
    const engine = createEngine();
    const listener = vi.fn();
    const unsubscribe = engine.subscribe(listener);
    engine.setOklch("primary", RED, { mode: "dark" });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener.mock.calls[0][0].themes.dark.primary).toEqual(RED);
    unsubscribe();
    engine.setLayout({ radius: "0" });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("overrides and clears component tokens", () => {
    const engine = createEngine();
    engine.setOklch("primary", RED, { component: "badge" });
    expect(engine.getResolvedTheme("light", "badge").primary).toEqual(RED);
    expect(engine.getConfig().primary).toEqual(LIGHT_THEME.primary);
    engine.clearComponentToken("badge", "light", "primary");
    expect(engine.getResolvedTheme("light", "badge").primary).toEqual(LIGHT_THEME.primary);
  });

  it("rejects invalid updates in strict mode and keeps the old theme", () => {
    const engine = createEngine({ strictValidation: true });
    expect(() => engine.setLayout({ radius: 4 as never })).toThrow(/layout\.radius/);
    expect(engine.getDefinition()).toEqual(BASE);
  });
});

describe("DOM", () => {
  const addStyles = (css: string) => {
    const style = document.createElement("style");
    style.textContent = css;
    document.head.appendChild(style);
  };

  it.each(["", "dark extra"])("reads both modes when <html class=%j>", (className) => {
    if (className) document.documentElement.className = className;
    addStyles(":root{--primary:oklch(0.3 0.1 10)} .dark{--primary:oklch(0.8 0.1 10)}");
    const { themes } = createEngine().syncDefinitionFromDom();
    expect(themes.light.primary.l).toBe(0.3);
    expect(themes.dark.primary.l).toBe(0.8);
    expect(document.documentElement.getAttribute("class")).toBe(className || null);
    expect(document.head.querySelectorAll("style")).toHaveLength(1);
  });

  it("keeps the default dark theme when the page has none", () => {
    addStyles(":root{--primary:oklch(0.3 0.1 10)}");
    expect(createEngine().syncDefinitionFromDom().themes.dark).toEqual(BASE.themes.dark);
  });

  it("supports attribute selectors", () => {
    const dark = '[data-theme="dark"]';
    addStyles(`:root{--ring:oklch(0.3 0 0)} ${dark}{--ring:oklch(0.8 0 0)}`);
    const { themes } = createEngine({ selectors: { dark } }).syncDefinitionFromDom();
    expect([themes.light.ring.l, themes.dark.ring.l]).toEqual([0.3, 0.8]);
    expect(document.documentElement.hasAttribute("data-theme")).toBe(false);
  });

  it("re-imports CSS written with custom selectors", () => {
    const selectors = { light: ".app", dark: ".app-night" };
    const source = createEngine({ selectors });
    source.setOklch("primary", RED, { mode: "dark" });
    const target = createEngine({ selectors });
    target.import(source.generateCss());
    expect(target.getConfig("dark").primary).toEqual(RED);
  });
});
