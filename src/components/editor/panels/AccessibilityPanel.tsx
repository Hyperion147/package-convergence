import React from "react";
import { Check, Wand2 } from "lucide-react";
import { fixThemeContrast } from "../../../core/accessibility";
import { AccessibilityReport } from "../../../types";
import { Button } from "../../ui/primitives";
import { MONO, MUTED_TEXT, Panel, StatTile, columns } from "../controls";
import { ThemeEditor } from "../useThemeEditor";

export function AccessibilityPanel({
  editor,
  report,
}: {
  editor: ThemeEditor;
  report: AccessibilityReport;
}) {
  const { mode, change } = editor;

  return (
    <Panel
      title="Accessibility QA"
      description={`WCAG contrast for the ${mode} theme. Component overrides are not checked.`}
    >
      <div style={columns(3)}>
        <StatTile label="Score" value={String(report.overallScore)} />
        <StatTile label="AA pairs" value={`${report.passingPairs}/${report.pairs.length}`} />
        <StatTile label="Min ratio" value={report.minimumContrast.toFixed(2)} />
      </div>

      {report.failingPairs > 0 && (
        <Button
          size="sm"
          onClick={() =>
            change((engine) => engine.setTheme(mode, fixThemeContrast(engine.getConfig(mode))))
          }
        >
          <Wand2 size={14} />
          Fix failing text colors
        </Button>
      )}

      {report.pairs.map((pair) => {
        const tone = pair.passesAA ? "34,197,94" : "239,68,68";
        return (
          <div
            key={pair.pair}
            style={{
              padding: "12px",
              borderRadius: "8px",
              border: `1px solid rgba(${tone},0.16)`,
              backgroundColor: `rgba(${tone},0.06)`,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "12px",
            }}
          >
            <div>
              <div style={{ fontSize: "13px", fontWeight: 600 }}>{pair.pair}</div>
              <div style={{ fontSize: "12px", color: MUTED_TEXT }}>
                {pair.passesAAA ? "Passes AAA" : pair.passesAA ? "Passes AA" : "Below AA"}
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              {pair.passesAA && <Check size={14} color="#86efac" />}
              <span style={MONO}>{pair.ratio.toFixed(2)}:1</span>
            </div>
          </div>
        );
      })}
    </Panel>
  );
}
