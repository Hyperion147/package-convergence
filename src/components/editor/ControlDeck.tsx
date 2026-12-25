import React, { useEffect, useState } from "react";
import { Copy, Download, Moon, RotateCcw, RotateCw, Sun } from "lucide-react";
import { SHADOW_KEYS, THEME_KEYS } from "../../core/constants";
import { defaultExportRegistry } from "../../core/exporters";
import { AccessibilityReport, ThemeMode } from "../../types";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../ui/primitives";
import { SelectField, StatTile, columns } from "./controls";
import { downloadText } from "./dom";
import { ThemeEditor } from "./useThemeEditor";

const MODES: Array<{ id: ThemeMode; label: string; icon: typeof Sun }> = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
];

const COPY_LABELS = { idle: "Copy", copied: "Copied", failed: "Copy failed" };

export function ControlDeck({
  editor,
  report,
  savedCount,
}: {
  editor: ThemeEditor;
  report: AccessibilityReport;
  savedCount: number;
}) {
  const { engine, mode, changeMode, undo, redo, canUndo, canRedo } = editor;
  const [format, setFormat] = useState("tailwind-v4");
  const [copyState, setCopyState] = useState<keyof typeof COPY_LABELS>("idle");

  useEffect(() => {
    if (copyState === "idle") {
      return;
    }
    const timer = window.setTimeout(() => setCopyState("idle"), 1500);
    return () => window.clearTimeout(timer);
  }, [copyState]);

  const copyExport = async () => {
    try {
      await navigator.clipboard.writeText(engine.export(format));
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  };

  const downloadExport = () => {
    const content = engine.export(format);
    const isJson = content.trimStart().startsWith("{");
    downloadText(
      isJson ? "theme.json" : "theme.css",
      content,
      isJson ? "application/json" : "text/css",
    );
  };

  return (
    <Card
      style={{
        background:
          "linear-gradient(135deg, rgba(16,185,129,0.10), rgba(255,255,255,0.035) 42%, rgba(255,255,255,0.02))",
      }}
    >
      <CardHeader>
        <CardTitle>Control Deck</CardTitle>
        <CardDescription>Mode, history, and export.</CardDescription>
      </CardHeader>
      <CardContent style={columns(2, "8px")}>
        <div role="group" aria-label="Theme mode" style={{ ...columns(2, "8px"), gridColumn: "span 2" }}>
          {MODES.map(({ id, label, icon: Icon }) => (
            <Button
              key={id}
              size="sm"
              variant={mode === id ? "default" : "secondary"}
              aria-pressed={mode === id}
              onClick={() => changeMode(id)}
            >
              <Icon size={14} />
              {label}
            </Button>
          ))}
        </div>

        <div style={{ gridColumn: "span 2" }}>
          <SelectField
            label="Export"
            value={format}
            options={defaultExportRegistry.list().map(({ id, label }) => ({ value: id, label }))}
            onChange={setFormat}
          />
        </div>
        <div style={columns(2, "8px")}>
          <Button size="sm" onClick={copyExport}>
            <Copy size={14} />
            <span aria-live="polite">{COPY_LABELS[copyState]}</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={downloadExport}>
            <Download size={14} />
            Download
          </Button>
        </div>
        <div style={columns(2, "8px")}>
          <Button variant="secondary" size="sm" onClick={undo} disabled={!canUndo}>
            <RotateCcw size={14} />
            Undo
          </Button>
          <Button variant="secondary" size="sm" onClick={redo} disabled={!canRedo}>
            <RotateCw size={14} />
            Redo
          </Button>
        </div>

        <div style={{ ...columns(3, "8px"), gridColumn: "span 2" }}>
          <StatTile label="QA" value={`${report.overallScore}/100`} />
          <StatTile label="Tokens" value={String(THEME_KEYS.length + SHADOW_KEYS.length)} />
          <StatTile label="Saved" value={String(savedCount)} />
        </div>
      </CardContent>
    </Card>
  );
}
