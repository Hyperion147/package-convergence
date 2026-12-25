import { useEffect, useState } from "react";
import { validateThemeDefinition } from "../../core/schema";
import { ThemeDefinition } from "../../types";
import { clone } from "../../utils/clone";

export interface SavedWorkspace {
  id: string;
  name: string;
  definition: ThemeDefinition;
  createdAt: string;
  updatedAt: string;
}

const STORAGE_KEY = "convergence-ui.workspaces.v1";

const createId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

const readWorkspaces = (): SavedWorkspace[] => {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
};

export const isLoadable = (workspace: SavedWorkspace) =>
  validateThemeDefinition(workspace.definition).valid;

export const useSavedWorkspaces = () => {
  const [workspaces, setWorkspaces] = useState<SavedWorkspace[]>([]);
  const [error, setError] = useState("");

  useEffect(() => setWorkspaces(readWorkspaces()), []);

  const persist = (next: SavedWorkspace[]): boolean => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      setError("This browser would not store the change. Storage may be full or blocked.");
      return false;
    }
    setError("");
    setWorkspaces(next);
    return true;
  };

  /** Saves under `name`, replacing a workspace that already uses it. */
  const save = (name: string, definition: ThemeDefinition): boolean => {
    const now = new Date().toISOString();
    const existing = workspaces.find((item) => item.name.toLowerCase() === name.toLowerCase());
    const workspace: SavedWorkspace = {
      id: existing?.id ?? createId(),
      name,
      definition: clone(definition),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    return persist(
      existing
        ? workspaces.map((item) => (item.id === existing.id ? workspace : item))
        : [workspace, ...workspaces],
    );
  };

  const remove = (id: string) => persist(workspaces.filter((item) => item.id !== id));

  return { workspaces, error, save, remove };
};
