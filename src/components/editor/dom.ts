import { upsertStyleElement } from "../../core/dom";
import { GOOGLE_FONTS } from "./constants";

const EDITOR_STYLES = `
.convergence-scroll-area { -ms-overflow-style: none; scrollbar-width: none; }
.convergence-scroll-area::-webkit-scrollbar { width: 0; height: 0; display: none; }
[data-convergence-editor] :is(button, input, textarea):focus-visible { outline: 2px solid #34d399 !important; outline-offset: 2px; }
`;

const BRIDGE_STYLES = `
* { letter-spacing: var(--letter-spacing, 0px); }
body, button, input, select, textarea { font-family: var(--font-sans) !important; }
code, pre, kbd, samp { font-family: var(--font-mono) !important; }
.border { border-width: var(--border-width, 1px) !important; border-style: var(--border-style, solid) !important; }
.rounded-sm { border-radius: calc(var(--radius, 0.75rem) - 4px) !important; }
.rounded, .rounded-md { border-radius: calc(var(--radius, 0.75rem) - 2px) !important; }
.rounded-lg { border-radius: var(--radius, 0.75rem) !important; }
.rounded-xl { border-radius: calc(var(--radius, 0.75rem) + 4px) !important; }
.rounded-2xl { border-radius: calc(var(--radius, 0.75rem) + 8px) !important; }
`;

export const ensureEditorStyles = () =>
  upsertStyleElement("convergence-editor-styles", EDITOR_STYLES);

/** Makes fonts, borders and radii on the host page follow the edited tokens. */
export const ensureBridgeStyles = () =>
  upsertStyleElement("convergence-global-bridge", BRIDGE_STYLES);

export const getFontName = (fontStack: string) =>
  fontStack.split(",")[0].replace(/['"]/g, "").trim();

export const loadGoogleFont = (fontStack: string) => {
  const name = getFontName(fontStack);
  const id = `convergence-font-${name.toLowerCase().replace(/\s+/g, "-")}`;
  if (!GOOGLE_FONTS.has(name) || document.getElementById(id)) {
    return;
  }

  const link = document.createElement("link");
  link.id = id;
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${name.replace(/\s+/g, "+")}:wght@300;400;500;600;700&display=swap`;
  document.head.appendChild(link);
};

export const downloadText = (filename: string, content: string, type: string) => {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

export const isTextField = (target: EventTarget | null) =>
  target instanceof HTMLTextAreaElement ||
  (target instanceof HTMLInputElement && !["color", "range"].includes(target.type));
