"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import { scoreThemeAccessibility } from "../core/accessibility";
import { ConvergenceEngine } from "../core/engine";
import { DEFAULT_THEME_DEFINITION } from "../defaults";
import { ThemeConfig, ThemeDefinition, ThemeSelectors } from "../types";
import { ConvergenceMark } from "./ConvergenceMark";
import { ControlDeck } from "./editor/ControlDeck";
import { TABS, Tab } from "./editor/constants";
import { MUTED_TEXT } from "./editor/controls";
import { ensureBridgeStyles, ensureEditorStyles, isTextField, loadGoogleFont } from "./editor/dom";
import { AccessibilityPanel } from "./editor/panels/AccessibilityPanel";
import { ColorsPanel } from "./editor/panels/ColorsPanel";
import { GeneratePanel } from "./editor/panels/GeneratePanel";
import { ImportPanel } from "./editor/panels/ImportPanel";
import { LayoutPanel } from "./editor/panels/LayoutPanel";
import { PresetsPanel } from "./editor/panels/PresetsPanel";
import { SavedPanel } from "./editor/panels/SavedPanel";
import { TypographyPanel } from "./editor/panels/TypographyPanel";
import { useSavedWorkspaces } from "./editor/useSavedWorkspaces";
import { useThemeEditor } from "./editor/useThemeEditor";
import { Button } from "./ui/primitives";

export interface ConvergenceProps {
  /**
   * Share an engine with your app, so changes made on either side show up on
   * both. Replaces `initialDefinition`, `initialConfig`, and `selectors`. Read once.
   */
  engine?: ConvergenceEngine;
  /** Starting light theme. Ignored when `initialDefinition` is set. Read once. */
  initialConfig?: ThemeConfig;
  /** Starting theme. Read once, on mount. */
  initialDefinition?: ThemeDefinition;
  className?: string;
  /** Adopt the theme variables already on the page. Default: true. */
  syncStart?: boolean;
  /** Called after every edit, undo, and redo. */
  onChange?: (definition: ThemeDefinition) => void;
  /** Where theme variables are written. Default: `:root` and `.dark`. Read once. */
  selectors?: Partial<ThemeSelectors>;
  /** Start with the editor open. Default: false. */
  defaultOpen?: boolean;
  /** Side of the screen for the button and panel. Default: "right". */
  side?: "left" | "right";
  /** Make host fonts, borders, and radii follow the tokens. Default: true. */
  bridgeStyles?: boolean;
  /** Load selected fonts from Google Fonts. Default: true. */
  loadFonts?: boolean;
}

export function Convergence({
  engine,
  initialConfig,
  initialDefinition,
  className,
  syncStart = true,
  onChange,
  selectors,
  defaultOpen = false,
  side = "right",
  bridgeStyles = true,
  loadFonts = true,
}: ConvergenceProps) {
  const editor = useThemeEditor({
    engine,
    initialTheme: initialDefinition ?? initialConfig ?? DEFAULT_THEME_DEFINITION,
    selectors,
    syncStart,
    onChange,
  });
  const saved = useSavedWorkspaces();
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [tab, setTab] = useState<Tab>("themes");
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  const { definition, mode, undo, redo } = editor;
  const { fontSans, fontSerif, fontMono } = definition.typography;
  const report = useMemo(
    () => scoreThemeAccessibility(definition.themes[mode]),
    [definition, mode],
  );

  useEffect(() => {
    ensureEditorStyles();
    if (bridgeStyles) ensureBridgeStyles();
  }, [bridgeStyles]);

  useEffect(() => {
    if (loadFonts) [fontSans, fontSerif, fontMono].forEach(loadGoogleFont);
  }, [loadFonts, fontSans, fontSerif, fontMono]);

  useEffect(() => {
    if (!isOpen) {
      if (wasOpen.current) triggerRef.current?.focus();
      return;
    }

    wasOpen.current = true;
    panelRef.current?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      // An open select handles Escape itself and marks the event as handled.
      if (event.defaultPrevented) {
        return;
      }
      const key = event.key.toLowerCase();
      const hasModifier = event.ctrlKey || event.metaKey;
      if (key === "escape") {
        setIsOpen(false);
      } else if (hasModifier && !isTextField(event.target) && (key === "z" || key === "y")) {
        event.preventDefault();
        if (key === "y" || event.shiftKey) redo();
        else undo();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, undo, redo]);

  if (!isOpen) {
    return (
      <button
        ref={triggerRef}
        type="button"
        aria-label="Open theme editor"
        className={className}
        style={{
          position: "fixed",
          [side]: "24px",
          bottom: "24px",
          zIndex: 9999,
          width: "50px",
          height: "50px",
          borderRadius: "999px",
          border: "1px solid rgba(255,255,255,0.12)",
          backgroundColor: "#09090b",
          color: "#fafafa",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 18px 36px rgba(0,0,0,0.35)",
          cursor: "pointer",
        }}
        onClick={() => setIsOpen(true)}
      >
        <ConvergenceMark size={24} />
      </button>
    );
  }

  const isRight = side === "right";

  return (
    <div
      className={className}
      data-convergence-editor=""
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        display: "flex",
        flexDirection: isRight ? "row" : "row-reverse",
        backgroundColor: "rgba(0,0,0,0.18)",
        overflow: "hidden",
        overscrollBehavior: "contain",
      }}
    >
      <div style={{ flex: 1 }} onClick={() => setIsOpen(false)} />
      <div
        ref={panelRef}
        role="dialog"
        aria-label="Theme Studio"
        tabIndex={-1}
        style={{
          width: "100%",
          maxWidth: "620px",
          height: "100dvh",
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          outline: "none",
          backgroundColor: "#08090a",
          color: "#f4f4f5",
          textAlign: "left",
          [isRight ? "borderLeft" : "borderRight"]: "1px solid rgba(255,255,255,0.08)",
          boxShadow: `${isRight ? "-24px" : "24px"} 0 64px rgba(0,0,0,0.36)`,
        }}
      >
        <header
          style={{
            padding: "14px",
            borderBottom: "1px solid rgba(255,255,255,0.08)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              style={{
                width: "38px",
                height: "38px",
                borderRadius: "8px",
                border: "1px solid rgba(255,255,255,0.08)",
                backgroundColor: "#101214",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <ConvergenceMark size={22} />
            </div>
            <div>
              <div style={{ fontSize: "16px", fontWeight: 700 }}>Theme Studio</div>
              <div style={{ fontSize: "12px", color: MUTED_TEXT, marginTop: "4px" }}>
                Edit tokens, check QA, import, save, and export.
              </div>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Close theme editor"
            onClick={() => setIsOpen(false)}
          >
            <X size={16} />
          </Button>
        </header>

        <div
          className="convergence-scroll-area"
          data-lenis-prevent=""
          data-lenis-prevent-wheel=""
          data-lenis-prevent-touch=""
          onWheelCapture={(event) => event.stopPropagation()}
          onTouchMoveCapture={(event) => event.stopPropagation()}
          style={{
            padding: "14px",
            overflowY: "auto",
            minHeight: 0,
            flex: 1,
            overscrollBehavior: "contain",
            WebkitOverflowScrolling: "touch",
            display: "flex",
            flexDirection: "column",
            gap: "12px",
          }}
        >
          <ControlDeck editor={editor} report={report} savedCount={saved.workspaces.length} />

          <nav
            aria-label="Editor sections"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(72px, 1fr))",
              gap: "8px",
            }}
          >
            {TABS.map(({ id, label, icon: Icon }) => (
              <Button
                key={id}
                variant={tab === id ? "default" : "secondary"}
                size="sm"
                aria-current={tab === id ? "true" : undefined}
                onClick={() => setTab(id)}
                style={{
                  width: "100%",
                  minHeight: "58px",
                  padding: 0,
                  flexDirection: "column",
                  gap: "6px",
                  backgroundColor: tab === id ? "#fafafa" : "#101114",
                }}
              >
                <Icon size={14} />
                {label}
              </Button>
            ))}
          </nav>

          {tab === "themes" && (
            <>
              <PresetsPanel editor={editor} />
              <GeneratePanel editor={editor} />
            </>
          )}
          {tab === "colors" && <ColorsPanel editor={editor} />}
          {tab === "typography" && <TypographyPanel editor={editor} />}
          {tab === "layout" && <LayoutPanel editor={editor} />}
          {tab === "accessibility" && <AccessibilityPanel editor={editor} report={report} />}
          {tab === "import" && <ImportPanel editor={editor} />}
          {tab === "saved" && <SavedPanel editor={editor} saved={saved} />}
        </div>
      </div>
    </div>
  );
}
