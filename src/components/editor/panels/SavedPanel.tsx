import React, { useState } from "react";
import { FolderOpen, Save, Trash2 } from "lucide-react";
import { Button, Input, Separator } from "../../ui/primitives";
import { ErrorMessage, MUTED_TEXT, Panel } from "../controls";
import { isLoadable, useSavedWorkspaces } from "../useSavedWorkspaces";
import { ThemeEditor } from "../useThemeEditor";

export function SavedPanel({
  editor,
  saved,
}: {
  editor: ThemeEditor;
  saved: ReturnType<typeof useSavedWorkspaces>;
}) {
  const [name, setName] = useState("");

  return (
    <Panel
      title="Saved workspaces"
      description="Named themes stored in this browser. Saving under an existing name replaces it."
    >
      <form
        style={{ display: "flex", gap: "8px", alignItems: "center" }}
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          if (name.trim() && saved.save(name.trim(), editor.definition)) setName("");
        }}
      >
        <Input
          aria-label="Theme name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Theme name"
        />
        <Button type="submit" disabled={!name.trim()}>
          <Save size={14} />
          Save
        </Button>
      </form>
      {saved.error && <ErrorMessage>{saved.error}</ErrorMessage>}

      <Separator />

      {saved.workspaces.length === 0 && (
        <div style={{ fontSize: "13px", color: MUTED_TEXT }}>No saved themes yet.</div>
      )}
      {saved.workspaces.map((workspace) => {
        const loadable = isLoadable(workspace);
        return (
          <div
            key={workspace.id}
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: "12px",
              alignItems: "center",
              padding: "12px",
              borderRadius: "8px",
              border: "1px solid rgba(255,255,255,0.08)",
              backgroundColor: "rgba(255,255,255,0.03)",
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: "13px", fontWeight: 700, color: "#fafafa" }}>
                {workspace.name}
              </div>
              <div style={{ fontSize: "12px", color: MUTED_TEXT }}>
                {loadable
                  ? `Updated ${new Date(workspace.updatedAt).toLocaleDateString()}`
                  : "Damaged, cannot be loaded"}
              </div>
            </div>
            <div style={{ display: "flex", gap: "8px", flexShrink: 0 }}>
              <Button
                variant="secondary"
                size="sm"
                disabled={!loadable}
                onClick={() => editor.change((engine) => engine.setDefinition(workspace.definition))}
              >
                <FolderOpen size={14} />
                Load
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Delete ${workspace.name}`}
                onClick={() => saved.remove(workspace.id)}
              >
                <Trash2 size={14} />
              </Button>
            </div>
          </div>
        );
      })}
    </Panel>
  );
}
