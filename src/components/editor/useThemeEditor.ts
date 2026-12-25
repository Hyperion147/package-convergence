import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRootModeController } from "../../core/dom";
import { ConvergenceEngine } from "../../core/engine";
import { DEFAULT_SELECTORS } from "../../core/exporters";
import { ThemeConfig, ThemeDefinition, ThemeMode, ThemeSelectors } from "../../types";

const HISTORY_LIMIT = 40;
const MERGE_WINDOW_MS = 600;

interface History {
  past: ThemeDefinition[];
  present: ThemeDefinition;
  future: ThemeDefinition[];
}

export interface ThemeEditorOptions {
  initialTheme: ThemeDefinition | ThemeConfig;
  selectors?: Partial<ThemeSelectors>;
  syncStart: boolean;
  onChange?: (definition: ThemeDefinition) => void;
}

/** Owns the engine, undo history and the light/dark mode being edited. */
export const useThemeEditor = ({
  initialTheme,
  selectors,
  syncStart,
  onChange,
}: ThemeEditorOptions) => {
  // Initial values are read once, so inline objects do not reset the editor.
  const [engine] = useState(
    () => new ConvergenceEngine(initialTheme, { autoApply: false, selectors }),
  );
  const [history, setHistory] = useState<History>(() => ({
    past: [],
    present: engine.getDefinition(),
    future: [],
  }));
  const [mode, setMode] = useState<ThemeMode>("light");
  const lastChange = useRef({ tag: "", time: 0 });
  const onChangeRef = useRef(onChange);

  const darkSelector = selectors?.dark ?? DEFAULT_SELECTORS.dark;
  const modeController = useMemo(() => createRootModeController(darkSelector), [darkSelector]);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (syncStart) {
      engine.syncDefinitionFromDom();
    }
    engine.setAutoApply(true);
    engine.applyDefinition();
    setHistory((current) => ({ ...current, present: engine.getDefinition() }));
  }, [engine, syncStart]);

  // Follow the page's own theme switch.
  useEffect(() => {
    if (!modeController) {
      return;
    }
    const update = () => setMode(modeController.get());
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributeFilter: [modeController.attribute] });
    return () => observer.disconnect();
  }, [modeController]);

  const changeMode = (next: ThemeMode) => {
    modeController?.set(next);
    setMode(next);
  };

  /**
   * Runs an edit and records it. Edits with the same tag in quick succession,
   * such as dragging a color picker, share one undo step.
   */
  const change = useCallback(
    (edit: (engine: ConvergenceEngine) => void, tag = "") => {
      const before = engine.getDefinition();
      edit(engine);
      const present = engine.getDefinition();

      const now = Date.now();
      const last = lastChange.current;
      const merge = tag !== "" && last.tag === tag && now - last.time < MERGE_WINDOW_MS;
      lastChange.current = { tag, time: now };

      setHistory(({ past }) => ({
        past: merge ? past : [...past, before].slice(-HISTORY_LIMIT),
        present,
        future: [],
      }));
      onChangeRef.current?.(present);
    },
    [engine],
  );

  const restore = (next: History) => {
    lastChange.current = { tag: "", time: 0 };
    engine.setDefinition(next.present);
    setHistory(next);
    onChangeRef.current?.(engine.getDefinition());
  };

  const { past, present, future } = history;

  const undo = () => {
    if (past.length > 0) {
      restore({
        past: past.slice(0, -1),
        present: past[past.length - 1],
        future: [present, ...future],
      });
    }
  };

  const redo = () => {
    if (future.length > 0) {
      restore({ past: [...past, present], present: future[0], future: future.slice(1) });
    }
  };

  return {
    engine,
    definition: present,
    mode,
    changeMode,
    change,
    undo,
    redo,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
  };
};

export type ThemeEditor = ReturnType<typeof useThemeEditor>;
