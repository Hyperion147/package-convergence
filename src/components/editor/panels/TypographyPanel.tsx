import React from "react";
import { TypographyConfig } from "../../../types";
import { Input, Label, Separator } from "../../ui/primitives";
import { FONT_OPTIONS } from "../constants";
import { DraftInput, MUTED_TEXT, Panel, SelectField, columns, stack } from "../controls";
import { getFontName } from "../dom";
import { ThemeEditor } from "../useThemeEditor";

const FONT_FIELDS = [
  { key: "fontSans", label: "Sans" },
  { key: "fontSerif", label: "Serif" },
  { key: "fontMono", label: "Monospace" },
] as const;

/** Keeps an imported font selectable even when it is not one of the presets. */
const fontOptions = (key: keyof typeof FONT_OPTIONS, current: string) =>
  Array.from(new Set([...FONT_OPTIONS[key], current]))
    .filter(Boolean)
    .map((value) => ({ value, label: getFontName(value) }));

export function TypographyPanel({ editor }: { editor: ThemeEditor }) {
  const { typography } = editor.definition;
  const letterSpacing = Number.parseFloat(typography.letterSpacing) || 0;
  const unit = typography.letterSpacing.match(/[a-z]+$/i)?.[0] ?? "px";
  const isRelative = unit === "em" || unit === "rem";

  const update = (patch: Partial<TypographyConfig>, tag?: string) =>
    editor.change((engine) => engine.setTypography(patch), tag);
  const updateSpacing = (value: string) =>
    update({ letterSpacing: `${value}${unit}` }, "letter-spacing");

  return (
    <Panel title="Typography" description="Fonts and spacing, shared by both modes.">
      <div style={columns(2)}>
        {FONT_FIELDS.map(({ key, label }) => (
          <SelectField
            key={key}
            label={label}
            value={typography[key]}
            options={fontOptions(key, typography[key])}
            onChange={(value) => update({ [key]: value })}
          />
        ))}
      </div>

      <div>
        <Label>Letter spacing ({unit})</Label>
        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          <Input
            type="range"
            aria-label="Letter spacing slider"
            min={isRelative ? "-0.1" : "-2"}
            max={isRelative ? "0.5" : "10"}
            step={isRelative ? "0.005" : "0.1"}
            value={letterSpacing}
            onChange={(event) => updateSpacing(event.target.value)}
            style={{ padding: 0, backgroundColor: "transparent", border: "none" }}
          />
          <DraftInput
            aria-label="Letter spacing"
            value={String(letterSpacing)}
            onCommit={(raw) => {
              const isValid = /^-?(\d+\.?\d*|\.\d+)$/.test(raw.trim());
              if (isValid) updateSpacing(String(Number(raw)));
              return isValid;
            }}
            style={{ width: "72px" }}
          />
        </div>
      </div>

      <Separator />

      <div
        style={{
          ...stack("8px"),
          padding: "14px",
          borderRadius: "8px",
          border: "1px solid rgba(255,255,255,0.07)",
          backgroundColor: "rgba(255,255,255,0.035)",
          letterSpacing: typography.letterSpacing,
        }}
      >
        <div style={{ fontFamily: typography.fontSans, fontSize: "18px", fontWeight: 700 }}>
          Readable, quiet, and adaptable.
        </div>
        <div style={{ fontFamily: typography.fontSerif, fontSize: "14px", color: MUTED_TEXT }}>
          The quick brown fox jumps over the lazy dog.
        </div>
        <div style={{ fontFamily: typography.fontMono, fontSize: "12px" }}>
          const total = 0123456789;
        </div>
      </div>
    </Panel>
  );
}
