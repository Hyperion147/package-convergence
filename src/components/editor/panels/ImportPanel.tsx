import React, { useState } from "react";
import { Upload } from "lucide-react";
import { Button, Textarea } from "../../ui/primitives";
import { ErrorMessage, MONO, Panel } from "../controls";
import { ThemeEditor } from "../useThemeEditor";

const PLACEHOLDER = `:root {
  --background: oklch(0.99 0 0);
  --foreground: oklch(0.12 0.01 260);
}

.dark {
  --background: oklch(0.12 0 0);
}`;

export function ImportPanel({ editor }: { editor: ThemeEditor }) {
  const [source, setSource] = useState("");
  const [error, setError] = useState("");

  const importTheme = () => {
    if (!source.trimStart().startsWith("{") && !/--[\w-]+\s*:/.test(source)) {
      setError("No CSS variables found. Paste rules such as :root { --primary: ... }.");
      return;
    }

    try {
      editor.change((engine) => engine.import(source, "auto"));
      setSource("");
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not import that theme.");
    }
  };

  return (
    <Panel
      title="Import theme"
      description="Paste CSS variables or Convergence theme JSON. The format is detected for you."
    >
      <Textarea
        aria-label="Theme source"
        value={source}
        onChange={(event) => {
          setSource(event.target.value);
          setError("");
        }}
        placeholder={PLACEHOLDER}
        style={{ ...MONO, minHeight: "220px" }}
      />
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <Button size="sm" onClick={importTheme} disabled={!source.trim()}>
        <Upload size={14} />
        Import
      </Button>
    </Panel>
  );
}
