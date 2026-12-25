import React, { useState } from "react";
import { ChevronDown, Plus, RotateCcw } from "lucide-react";
import { resolveThemeForComponent } from "../../../core/exporters";
import { OklchColor, ThemeKey } from "../../../types";
import { convertOklchToHex, formatOklch, parseCssColor } from "../../../utils/color";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from "../../ui/primitives";
import { COLOR_GROUPS } from "../constants";
import { ColorSwatch, DraftInput, MONO, MUTED_TEXT, Panel, SelectField, stack } from "../controls";
import { ThemeEditor } from "../useThemeEditor";

/** Radix Select reserves the empty string, so the whole theme needs a value of its own. */
const WHOLE_THEME = ":theme";

function ColorRow({
  themeKey,
  color,
  onChange,
  onReset,
}: {
  themeKey: ThemeKey;
  color: OklchColor;
  onChange: (color: OklchColor) => void;
  onReset?: () => void;
}) {
  const label = themeKey.replace(/-/g, " ");

  return (
    <div
      style={{
        ...stack("8px"),
        padding: "12px",
        borderRadius: "8px",
        border: `1px solid ${onReset ? "rgba(52,211,153,0.35)" : "rgba(255,255,255,0.06)"}`,
        backgroundColor: "rgba(255,255,255,0.02)",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: "8px", alignItems: "center" }}>
        <span style={{ fontSize: "13px", fontWeight: 600, color: "#fafafa" }}>{label}</span>
        <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <span style={{ ...MONO, color: MUTED_TEXT }}>{convertOklchToHex(color)}</span>
          {onReset && (
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Reset ${label} to the theme value`}
              onClick={onReset}
              style={{ width: "22px", height: "22px" }}
            >
              <RotateCcw size={12} />
            </Button>
          )}
        </span>
      </div>
      <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
        <ColorSwatch label={`Pick ${label}`} color={color} onChange={onChange} />
        <DraftInput
          aria-label={`${label} value`}
          value={formatOklch(color, 3)}
          onCommit={(raw) => {
            const parsed = parseCssColor(raw);
            if (parsed) onChange(parsed);
            return parsed !== null;
          }}
          style={MONO}
        />
      </div>
    </div>
  );
}

function ScopePanel({
  components,
  scope,
  onChange,
}: {
  components: string[];
  scope?: string;
  onChange: (scope?: string) => void;
}) {
  const [name, setName] = useState("");
  const names = scope && !components.includes(scope) ? [...components, scope] : components;

  return (
    <Panel
      title="Scope"
      description="Edit the whole theme, or override colors for elements marked with data-convergence-component."
    >
      <SelectField
        label="Editing"
        value={scope ?? WHOLE_THEME}
        options={[
          { value: WHOLE_THEME, label: "Whole theme" },
          ...names.map((value) => ({ value, label: value })),
        ]}
        onChange={(value) => onChange(value === WHOLE_THEME ? undefined : value)}
      />
      <form
        style={{ display: "flex", gap: "8px" }}
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          if (name.trim()) onChange(name.trim());
          setName("");
        }}
      >
        <Input
          aria-label="New component name"
          placeholder="Add a component, e.g. badge"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <Button type="submit" variant="secondary" disabled={!name.trim()}>
          <Plus size={14} />
          Add
        </Button>
      </form>
    </Panel>
  );
}

export function ColorsPanel({ editor }: { editor: ThemeEditor }) {
  const { definition, mode, change } = editor;
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [scope, setScope] = useState<string>();

  const theme = resolveThemeForComponent(definition, mode, scope);
  const overrides = scope ? definition.components?.[scope]?.[mode] : undefined;

  return (
    <div style={stack()}>
      <ScopePanel
        components={Object.keys(definition.components ?? {})}
        scope={scope}
        onChange={setScope}
      />

      {COLOR_GROUPS.map((group) => {
        const isOpen = Boolean(openGroups[group.name]);
        return (
          <Card key={group.name} style={{ backgroundColor: isOpen ? "#101114" : "#0f1012" }}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenGroups((current) => ({ ...current, [group.name]: !isOpen }))}
              style={{
                width: "100%",
                textAlign: "left",
                background: "transparent",
                border: "none",
                color: "inherit",
                cursor: "pointer",
                padding: 0,
              }}
            >
              <CardHeader
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "12px",
                  paddingBottom: isOpen ? "10px" : "14px",
                }}
              >
                <div>
                  <CardTitle>{group.name}</CardTitle>
                  <CardDescription>{group.description}</CardDescription>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "4px", flexShrink: 0 }}>
                  <Badge>{group.keys.length} tokens</Badge>
                  <ChevronDown
                    size={16}
                    style={{
                      color: MUTED_TEXT,
                      transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                      transition: "transform 160ms ease",
                    }}
                  />
                </div>
              </CardHeader>
            </button>
            {isOpen && (
              <CardContent
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                  gap: "10px",
                }}
              >
                {group.keys.map((key) => (
                  <ColorRow
                    key={key}
                    themeKey={key}
                    color={theme[key]}
                    onChange={(color) =>
                      change(
                        // `a` is explicit so an opaque color clears earlier alpha.
                        (engine) =>
                          engine.setOklch(key, { a: undefined, ...color }, { mode, component: scope }),
                        `color:${mode}:${scope ?? ""}:${key}`,
                      )
                    }
                    onReset={
                      scope && overrides?.[key]
                        ? () => change((engine) => engine.clearComponentToken(scope, mode, key))
                        : undefined
                    }
                  />
                ))}
              </CardContent>
            )}
          </Card>
        );
      })}
    </div>
  );
}
