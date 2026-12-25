import React, { useId } from "react";
import { SHADOW_KEYS } from "../../../core/constants";
import { LayoutConfig, ShadowKey } from "../../../types";
import { formatOklch } from "../../../utils/color";
import { Input, Label } from "../../ui/primitives";
import { ColorSwatch, MONO, MUTED_TEXT, Panel, SelectField, columns } from "../controls";
import { ThemeEditor } from "../useThemeEditor";

const BORDER_STYLES = ["solid", "dashed", "dotted"].map((value) => ({ value, label: value }));

const SHADOW_SIZES = SHADOW_KEYS.filter(
  (key): key is Exclude<ShadowKey, "shadow-color"> => key !== "shadow-color",
);

export function LayoutPanel({ editor }: { editor: ThemeEditor }) {
  const { definition, mode, change } = editor;
  const { layout, shadows } = definition;
  const theme = definition.themes[mode];
  const id = useId();

  const updateLayout = (key: keyof LayoutConfig, value: string) =>
    change((engine) => engine.setLayout({ [key]: value }), `layout:${key}`);

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
        gap: "10px",
      }}
    >
      <Panel title="Layout tokens" description="Radius and borders, shared by both modes.">
        <div style={columns(2)}>
          <div>
            <Label htmlFor={`${id}-radius`}>Radius</Label>
            <Input
              id={`${id}-radius`}
              value={layout.radius}
              onChange={(event) => updateLayout("radius", event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor={`${id}-border-width`}>Border width</Label>
            <Input
              id={`${id}-border-width`}
              value={layout.borderWidth}
              onChange={(event) => updateLayout("borderWidth", event.target.value)}
            />
          </div>
        </div>

        <SelectField
          label="Border style"
          value={layout.borderStyle}
          options={BORDER_STYLES}
          onChange={(value) => updateLayout("borderStyle", value)}
        />

        <div style={columns(3)}>
          {(["shadow-xs", "shadow-md", "shadow-xl"] as const).map((key) => (
            <div
              key={key}
              style={{
                height: "72px",
                borderRadius: layout.radius,
                border: `${layout.borderWidth} ${layout.borderStyle} ${formatOklch(theme.border)}`,
                backgroundColor: formatOklch(theme.card),
                boxShadow: shadows[key],
              }}
            />
          ))}
        </div>
      </Panel>

      <Panel title="Shadows" description="Set the tint token, then tune each shadow.">
        <div>
          <Label>Shadow tint</Label>
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <ColorSwatch
              label="Pick shadow tint"
              color={shadows["shadow-color"]}
              onChange={(color) =>
                change(
                  (engine) =>
                    engine.setShadow("shadow-color", {
                      ...color,
                      a: shadows["shadow-color"].a,
                    }),
                  "shadow:shadow-color",
                )
              }
            />
            <div style={{ fontSize: "12px", color: MUTED_TEXT }}>
              Keep shadows neutral or give them a slight brand tint.
            </div>
          </div>
        </div>

        {SHADOW_SIZES.map((key) => (
          <div key={key}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px", gap: "8px" }}>
              <Label htmlFor={`${id}-${key}`} style={{ marginBottom: 0 }}>
                {key}
              </Label>
              <div
                style={{
                  width: "40px",
                  height: "24px",
                  borderRadius: "6px",
                  backgroundColor: "#f4f4f5",
                  boxShadow: shadows[key],
                }}
              />
            </div>
            <Input
              id={`${id}-${key}`}
              value={shadows[key]}
              onChange={(event) =>
                change((engine) => engine.setShadow(key, event.target.value), `shadow:${key}`)
              }
              style={{ ...MONO, fontSize: "11px" }}
            />
          </div>
        ))}
      </Panel>
    </div>
  );
}
