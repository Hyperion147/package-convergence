import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRootModeController } from "../../core/dom";
import { ConvergenceEngine } from "../../core/engine";
import { ThemeConfig, ThemeDefinition, ThemeMode, ThemeSelectors } from "../../types";

const HISTORY_LIMIT = 40;
const MERGE_WINDOW_MS = 600;

interface History {
  past: ThemeDefinition[];
  present: ThemeDefinition;
  future: ThemeDefinition[];
}

export interface ThemeEditorOptions {
  /** Shared engine. When set, `initialTheme` and `selectors` are not used. */
  engine?: ConvergenceEngine;
  initialTheme: ThemeDefinition | ThemeConfig;
  selectors?: Partial<ThemeSelectors>;
  syncStart: boolean;
  onChange?: (definition: ThemeDefinition) => void;
}

/** Owns the undo history and the light/dark mode being edited. */
export const useThemeEditor = ({
  engine: sharedEngine,
  initialTheme,
  selectors,
  syncStart,
  onChange,
}: ThemeEditorOptions) => {
  // Initial values are read once, so inline objects do not reset the editor.
  const [engine] = useState(
    () => sharedEngine ?? new ConvergenceEngine(initialTheme, { autoApply: false, selectors }),
  );
  const [history, setHistory] = useState<History>(() => ({
    past: [],
    present: engine.getDefinition(),
    future: [],
  }));
  const [mode, setMode] = useState<ThemeMode>("light");
  const current = useRef(history.present);
  const lastChange = useRef({ tag: "", time: 0 });
  const ignoreEngineEvents = useRef(false);
  const onChangeRef = useRef(onChange);

  const modeController = useMemo(
    () => createRootModeController(engine.getSelectors().dark),
    [engine],
  );

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  /** Runs engine calls that this hook records itself. */
  const withoutEvents = useCallback((run: () => void) => {
    ignoreEngineEvents.current = true;
    try {
      run();
    } finally {
      ignoreEngineEvents.current = false;
    }
  }, []);

  /** Adds an undo step, unless the edit continues the previous one. */
  const record = useCallback((present: ThemeDefinition, tag = "") => {
    const now = Date.now();
    const last = lastChange.current;
    const merge = tag !== "" && last.tag === tag && now - last.time < MERGE_WINDOW_MS;
    const before = current.current;
    lastChange.current = { tag, time: now };
    current.current = present;

    setHistory(({ past }) => ({
      past: merge ? past : [...past, before].slice(-HISTORY_LIMIT),
      present,
      future: [],
    }));
    onChangeRef.current?.(present);
  }, []);

  useEffect(() => {
    withoutEvents(() => {
      if (syncStart) engine.syncDefinitionFromDom();
    });
    engine.setAutoApply(true);
    engine.applyDefinition();
    current.current = engine.getDefinition();
    setHistory((previous) => ({ ...previous, present: current.current }));
  }, [engine, syncStart, withoutEvents]);

  // Pick up changes the host app makes through a shared engine.
  useEffect(
    () =>
      engine.subscribe((definition) => {
        if (!ignoreEngineEvents.current) record(definition);
      }),
    [engine, record],
  );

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
    (edit: (engine: ConvergenceEngine) => void, tag?: string) => {
      withoutEvents(() => edit(engine));
      record(engine.getDefinition(), tag);
    },
    [engine, record, withoutEvents],
  );

  const restore = (next: History) => {
    lastChange.current = { tag: "", time: 0 };
    withoutEvents(() => engine.setDefinition(next.present));
    current.current = next.present;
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
