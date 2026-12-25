// @vitest-environment jsdom
import { StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Convergence, ConvergenceEngine, ConvergenceProps, DEFAULT_THEME_DEFINITION as BASE, THEME_PRESETS } from "../src";

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const click = (name: string | RegExp) => fireEvent.click(button(name));
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const runtimeCss = () => document.getElementById("convergence-theme-runtime")!.textContent!;

const open = (props: ConvergenceProps = {}) =>
  render(
    <StrictMode>
      <Convergence defaultOpen loadFonts={false} {...props} />
    </StrictMode>,
  );

beforeEach(() => {
  document.head.innerHTML = "";
  document.documentElement.removeAttribute("class");
  localStorage.clear();
});
afterEach(cleanup);

describe("Convergence", () => {
  it("opens, closes on Escape, and restores focus and scrolling", () => {
    open({ defaultOpen: false });
    click("Open theme editor");
    expect(document.activeElement).toBe(screen.getByRole("dialog"));
    expect(document.body.style.overflow).toBe("hidden");
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(button("Open theme editor"));
    expect(document.body.style.overflow).toBe("");
  });

  it("edits the selected mode and follows the page's own switch", async () => {
    const onChange = vi.fn();
    open({ onChange });
    click("Colors");
    click(/^Base/);
    click("Dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    type("background value", "#ff0000");
    const { themes } = onChange.mock.lastCall![0];
    expect(themes.dark.background.l).toBeCloseTo(0.628, 2);
    expect(themes.light).toEqual(BASE.themes.light);

    await act(async () => document.documentElement.classList.remove("dark"));
    expect(button("Light").getAttribute("aria-pressed")).toBe("true");
  });

  it("keeps half-typed colors without applying them", () => {
    const onChange = vi.fn();
    open({ onChange });
    click("Colors");
    click(/^Base/);
    type("background value", "oklch(0.5 0.1");
    const input = screen.getByLabelText<HTMLInputElement>("background value");
    expect(input.value).toBe("oklch(0.5 0.1");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.blur(input);
    expect(input.value).toBe("oklch(0.990 0.000 0.000)");
  });

  it("groups a drag into one undo step", () => {
    open();
    const before = runtimeCss();
    click("Colors");
    click(/^Base/);
    for (const color of ["#ff0000", "#ee0000", "#dd0000"]) type("Pick background", color);
    const after = runtimeCss();
    expect(after).not.toBe(before);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "z", ctrlKey: true });
    expect(runtimeCss()).toBe(before);
    expect(button("Undo")).toHaveProperty("disabled", true);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "z", ctrlKey: true, shiftKey: true });
    expect(runtimeCss()).toBe(after);
  });

  it("keeps edits when the parent passes a new initialDefinition object", () => {
    const { rerender } = render(<Convergence defaultOpen loadFonts={false} initialDefinition={{ ...BASE }} />);
    click("Layout");
    type("Radius", "2rem");
    rerender(<Convergence defaultOpen loadFonts={false} initialDefinition={{ ...BASE }} />);
    expect(runtimeCss()).toContain("--radius: 2rem;");
  });

  it("creates and resets a component override", () => {
    open();
    click("Colors");
    type("New component name", "badge");
    click("Add");
    click(/^Base/);
    type("background value", "#ff0000");
    expect(runtimeCss()).toContain('[data-convergence-component="badge"]');
    click("Reset background to the theme value");
    expect(runtimeCss()).not.toContain('[data-convergence-component="badge"]');
  });

  it("generates a theme and fixes contrast", () => {
    const onChange = vi.fn();
    const initialDefinition = structuredClone(BASE);
    initialDefinition.themes.light.foreground = { l: 0.95, c: 0, h: 0 };
    open({ onChange, initialDefinition });
    click("QA");
    click("Fix failing text colors");
    expect(screen.queryByRole("button", { name: "Fix failing text colors" })).toBeNull();
    click("Themes");
    click("Generate theme");
    expect(onChange.mock.lastCall![0].themes.dark).not.toEqual(BASE.themes.dark);
  });

  it("applies a preset to both modes in one undo step", () => {
    const onChange = vi.fn();
    open({ onChange });
    expect(screen.getAllByRole("button", { name: /^Apply .* preset$/ })).toHaveLength(10);
    click("Apply Tidepool preset");
    const { themes, shadows } = THEME_PRESETS.find(({ id }) => id === "tidepool")!;
    expect(onChange.mock.lastCall![0]).toEqual({ ...BASE, themes, shadows });
    expect(button("Apply Tidepool preset").getAttribute("aria-pressed")).toBe("true");
    click("Undo");
    expect(onChange.mock.lastCall![0]).toEqual(BASE);
  });

  it("imports either format and explains failures", () => {
    open();
    click("Import");
    const importWith = (source: string) => {
      type("Theme source", source);
      fireEvent.click(screen.getAllByRole("button", { name: "Import" }).at(-1)!);
    };
    importWith("not a theme");
    expect(screen.getByRole("alert").textContent).toMatch(/No CSS variables/);
    importWith("{}");
    expect(screen.getByRole("alert").textContent).toMatch(/Invalid Convergence theme/);
    importWith(":root { --radius: 9px }");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(runtimeCss()).toContain("--radius: 9px;");
  });

  it("saves, reloads and survives damaged storage", () => {
    localStorage.setItem(
      "convergence-ui.workspaces.v1",
      JSON.stringify([{ id: "1", name: "Broken", definition: {}, updatedAt: "" }]),
    );
    open();
    click("Saved");
    expect(screen.getByText(/Damaged/)).toBeTruthy();
    type("Theme name", "Mine");
    click("Save");
    expect(button("Delete Mine")).toBeTruthy();

    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    click("Delete Mine");
    expect(screen.getByRole("alert").textContent).toMatch(/would not store/);
    expect(button("Delete Mine")).toBeTruthy();
  });

  it("reports a blocked clipboard", async () => {
    vi.stubGlobal("navigator", {
      ...navigator,
      clipboard: { writeText: () => Promise.reject(new Error("denied")) },
    });
    open();
    await act(async () => click("Copy"));
    expect(button("Copy failed")).toBeTruthy();
    vi.unstubAllGlobals();
  });

  it("records changes made through a shared engine", () => {
    const engine = new ConvergenceEngine(BASE, { autoApply: false });
    const onChange = vi.fn();
    open({ engine, onChange });
    expect(button("Undo")).toHaveProperty("disabled", true);
    act(() => engine.setLayout({ radius: "3rem" }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(runtimeCss()).toContain("--radius: 3rem;");
    click("Undo");
    expect(engine.getDefinition().layout).toEqual(BASE.layout);
    expect(button("Undo")).toHaveProperty("disabled", true);
  });

  it("can leave host styles alone", () => {
    open({ bridgeStyles: false });
    expect(document.getElementById("convergence-global-bridge")).toBeNull();
    expect(document.querySelector("link")).toBeNull();
  });
});
