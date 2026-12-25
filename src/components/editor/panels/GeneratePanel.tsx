import React, { useState } from "react";
import { Sparkles } from "lucide-react";
import { COLOR_HARMONIES, ColorHarmony, generateTheme } from "../../../core/generate";
import { formatOklch, parseCssColor } from "../../../utils/color";
import { Button } from "../../ui/primitives";
import { ColorSwatch, DraftInput, MONO, Panel, SelectField } from "../controls";
import { ThemeEditor } from "../useThemeEditor";

const HARMONY_OPTIONS = COLOR_HARMONIES.map((value) => ({
  value,
  label: value[0].toUpperCase() + value.slice(1),
}));

export function GeneratePanel({ editor }: { editor: ThemeEditor }) {
  const [seed, setSeed] = useState({ l: 0.55, c: 0.2, h: 262 });
  const [harmony, setHarmony] = useState<ColorHarmony>("analogous");

  const generate = () =>
    editor.change((engine) =>
      engine.setDefinition({
        ...engine.getDefinition(),
        themes: generateTheme(seed, { harmony }),
      }),
    );

  return (
    <Panel
      title="Generate from a brand color"
      description="Builds matching light and dark themes that meet AA contrast."
    >
      <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
        <ColorSwatch label="Pick brand color" color={seed} onChange={setSeed} />
        <DraftInput
          aria-label="Brand color"
          value={formatOklch(seed, 3)}
          onCommit={(raw) => {
            const parsed = parseCssColor(raw);
            if (parsed) setSeed(parsed);
            return parsed !== null;
          }}
          style={MONO}
        />
      </div>
      <SelectField
        label="Harmony"
        value={harmony}
        options={HARMONY_OPTIONS}
        onChange={(value) => setHarmony(value as ColorHarmony)}
      />
      <Button size="sm" onClick={generate}>
        <Sparkles size={14} />
        Generate theme
      </Button>
    </Panel>
  );
}
