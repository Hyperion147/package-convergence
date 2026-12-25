import React from "react";
import { Check } from "lucide-react";
import { THEME_PRESETS, ThemePreset } from "../../../presets";
import { ThemeConfig } from "../../../types";
import { formatOklch } from "../../../utils/color";
import { MUTED_TEXT, Panel, columns } from "../controls";
import { ThemeEditor } from "../useThemeEditor";

const CHART_KEYS = ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"] as const;

const bar = (width: string, height: string, background: string): React.CSSProperties => ({
  width,
  height,
  borderRadius: "3px",
  backgroundColor: background,
});

/** A miniature page drawn with one theme's colors. */
function ThemePreview({ theme }: { theme: ThemeConfig }) {
  return (
    <div style={{ flex: 1, padding: "10px", backgroundColor: formatOklch(theme.background) }}>
      <div
        style={{
          display: "grid",
          gap: "6px",
          padding: "8px",
          borderRadius: "6px",
          border: `1px solid ${formatOklch(theme.border)}`,
          backgroundColor: formatOklch(theme.card),
        }}
      >
        <div style={bar("70%", "5px", formatOklch(theme.foreground))} />
        <div style={bar("90%", "4px", formatOklch(theme["muted-foreground"]))} />
        <div style={{ display: "flex", gap: "4px" }}>
          <div style={bar("50%", "14px", formatOklch(theme.primary))} />
          <div style={bar("50%", "14px", formatOklch(theme.accent))} />
        </div>
        <div style={{ display: "flex", gap: "3px" }}>
          {CHART_KEYS.map((key) => (
            <div key={key} style={bar("20%", "5px", formatOklch(theme[key]))} />
          ))}
        </div>
      </div>
    </div>
  );
}

export function PresetsPanel({ editor }: { editor: ThemeEditor }) {
  const current = JSON.stringify(editor.definition.themes);

  const apply = ({ themes, shadows }: ThemePreset) =>
    editor.change((engine) =>
      engine.setDefinition({ ...engine.getDefinition(), themes, shadows }),
    );

  return (
    <Panel
      title="Presets"
      description="Each one sets the light and dark colors and the shadows. Fonts and layout stay as they are."
    >
      <div style={columns(2)}>
        {THEME_PRESETS.map((preset) => {
          const isActive = JSON.stringify(preset.themes) === current;
          return (
            <button
              key={preset.id}
              type="button"
              aria-label={`Apply ${preset.name} preset`}
              aria-pressed={isActive}
              onClick={() => apply(preset)}
              style={{
                padding: 0,
                overflow: "hidden",
                textAlign: "left",
                cursor: "pointer",
                color: "#fafafa",
                backgroundColor: "rgba(255,255,255,0.03)",
                border: `1px solid ${isActive ? "#34d399" : "rgba(255,255,255,0.10)"}`,
                borderRadius: "8px",
              }}
            >
              <div style={{ display: "flex" }}>
                <ThemePreview theme={preset.themes.light} />
                <ThemePreview theme={preset.themes.dark} />
              </div>
              <div style={{ padding: "10px 12px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", fontWeight: 700 }}>
                  {preset.name}
                  {isActive && <Check size={14} color="#34d399" />}
                </div>
                <div style={{ marginTop: "2px", fontSize: "12px", color: MUTED_TEXT }}>
                  {preset.description}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </Panel>
  );
}
