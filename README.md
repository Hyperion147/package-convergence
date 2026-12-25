# Convergence UI

Convergence UI is a headless OKLCH theme engine with a React editor for semantic design tokens. It is built for teams shipping CSS-variable themes in Tailwind v4 and modern React apps.

## What it does

- Typed `ThemeDefinition` model for light and dark themes
- Headless engine for reading, updating, validating, importing, and exporting tokens
- Floating React editor with light and dark editing, presets, undo, and saved workspaces
- Full light and dark themes generated from one brand color, with AA contrast
- Contrast scoring, plus automatic fixes for failing text colors
- CSS import that handles `:root`, `.dark`, `@theme`, `var()` references, and alpha
- Export to Tailwind v4, CSS variables, shadcn/ui, design tokens, and JSON
- Per-component overrides through `data-convergence-component`
- A server-safe `convergence-ui/core` entry for SSR and build scripts

## Installation

```bash
npm install convergence-ui
```

## Quick start

### Add the editor

```tsx
import { Convergence } from "convergence-ui";

export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Convergence />
    </>
  );
}
```

On mount, the editor adopts the light and dark variables already on the page. Its Light and Dark buttons switch the `dark` class on `<html>`, and it follows changes your own theme switch makes there.

#### Editor props

| Prop | Default | Purpose |
| --- | --- | --- |
| `initialDefinition` | built-in theme | Starting theme. Read once, on mount. |
| `initialConfig` | none | Starting light theme only. Ignored if `initialDefinition` is set. |
| `syncStart` | `true` | Adopt the theme variables already on the page. |
| `onChange` | none | Called with the full definition after every edit, undo, and redo. |
| `selectors` | `:root`, `.dark` | Where variables are written, e.g. `{ dark: '[data-theme="dark"]' }`. |
| `defaultOpen` | `false` | Start with the editor open. |
| `side` | `"right"` | Side of the screen for the button and panel. |
| `bridgeStyles` | `true` | Make host fonts, borders, and radii follow the tokens, using `!important` rules. |
| `loadFonts` | `true` | Load the selected fonts from Google Fonts. |
| `engine` | none | Share a `ConvergenceEngine` with your app. Replaces `initialDefinition`, `initialConfig`, and `selectors`. |
| `className` | none | Class for the button and the panel overlay. |

To change the theme from your own UI, share an engine:

```tsx
"use client";

const engine = new ConvergenceEngine(DEFAULT_THEME_DEFINITION, { autoApply: false });

<Convergence engine={engine} />
<button onClick={() => engine.setLayout({ radius: "0" })}>Square corners</button>
```

Changes made this way update the page and can be undone in the editor.

Shortcuts while open: `Esc` closes, `Ctrl/Cmd+Z` undoes, `Ctrl/Cmd+Shift+Z` redoes.

### Use the engine directly

```ts
import {
  ConvergenceEngine,
  DEFAULT_THEME_DEFINITION,
  scoreThemeAccessibility,
} from "convergence-ui/core";

const engine = new ConvergenceEngine(DEFAULT_THEME_DEFINITION, {
  autoApply: false,
});

engine.setOklch("primary", { l: 0.64, c: 0.18, h: 262 }, { mode: "light" });
engine.setTypography({ fontSans: "Inter, sans-serif" });

const unsubscribe = engine.subscribe((definition) => console.log(definition));

const tailwindTheme = engine.export("tailwind-v4");
const jsonTheme = engine.export("json");
const report = scoreThemeAccessibility(engine.getDefinition().themes.light);
```

### Render theme CSS during SSR

```tsx
import {
  ConvergenceThemeStyle,
  DEFAULT_THEME_DEFINITION,
} from "convergence-ui/core";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <ConvergenceThemeStyle definition={DEFAULT_THEME_DEFINITION} />
      </head>
      <body>{children}</body>
    </html>
  );
}
```

Import from `convergence-ui/core` in server components. The main entry is marked `"use client"`, so its values are not readable on the server.

## Presets

Ten presets ship with matching light and dark themes. Pick one in the editor's Themes tab, or use `THEME_PRESETS` in code. All of them meet AA contrast.

| Preset | Look |
| --- | --- |
| Default | Neutral black and white |
| Cold | Glacier blue over deep navy |
| Warm | Peach and baked terracotta |
| Verdant | Fresh leaf and forest floor |
| Tidepool | Deep teal against wet sand |
| Afterglow | Burnt orange on cloud white |
| Flat White | Espresso, cocoa, and steamed milk |
| Velvet Rose | Dusty rose with plum shadows |
| Wisteria | Hazy violet at blue hour |
| Voltage | Graphite with a jolt of lime |

```ts
import { DEFAULT_THEME_DEFINITION, THEME_PRESETS } from "convergence-ui/core";

const { themes, shadows } = THEME_PRESETS.find(({ id }) => id === "tidepool")!;
const definition = { ...DEFAULT_THEME_DEFINITION, themes, shadows };
```

The older `PRESETS` and `PRESET_SHADOWS` exports still work. They hold single palettes rather than pairs.

## Generate a theme

```ts
import {
  ConvergenceEngine,
  DEFAULT_THEME_DEFINITION,
  convertHexToOklch,
  generateTheme,
} from "convergence-ui/core";

const themes = generateTheme(convertHexToOklch("#3b82f6"), {
  harmony: "triadic", // or "monochromatic", "analogous", "complementary"
});

const engine = new ConvergenceEngine({ ...DEFAULT_THEME_DEFINITION, themes });
```

## Theme shape

Colors are `{ l, c, h, a? }`. Leave out `a` for opaque colors.

```ts
import type { ThemeDefinition } from "convergence-ui";

const theme: ThemeDefinition = {
  themes: {
    light: { /* semantic OKLCH tokens */ },
    dark: { /* semantic OKLCH tokens */ },
  },
  typography: {
    fontSans: "Inter, sans-serif",
    fontSerif: "Georgia, serif",
    fontMono: '"JetBrains Mono", monospace',
    letterSpacing: "0px",
  },
  layout: {
    radius: "0.75rem",
    borderWidth: "1px",
    borderStyle: "solid",
  },
  shadows: {
    "shadow-color": { l: 0, c: 0, h: 0, a: 1 },
    "shadow-2xs": "0 1px 3px 0px oklch(0 0 0 / 0.05)",
    "shadow-xs": "0 1px 3px 0px oklch(0 0 0 / 0.05)",
    "shadow-sm": "0 1px 3px 0px oklch(0 0 0 / 0.10)",
    shadow: "0 1px 3px 0px oklch(0 0 0 / 0.10)",
    "shadow-md": "0 1px 3px 0px oklch(0 0 0 / 0.10)",
    "shadow-lg": "0 1px 3px 0px oklch(0 0 0 / 0.10)",
    "shadow-xl": "0 1px 3px 0px oklch(0 0 0 / 0.10)",
    "shadow-2xl": "0 1px 3px 0px oklch(0 0 0 / 0.25)",
  },
};
```

## Import and export

| Format | Output |
| --- | --- |
| `tailwind-v4` | CSS variables plus a `@theme inline` block |
| `css`, `shadcn` | CSS variables |
| `shadcn-registry` | A `registry:theme` item for `npx shadcn add ./theme.json` |
| `design-tokens` | Design Tokens Community Group JSON, without shadows or component overrides |
| `json` | The full theme definition, which can be imported again |

```ts
engine.export("tailwind-v4", { includeComments: true });
engine.export("css", { minify: true });
```

Register your own format and it also appears in the editor:

```ts
import { convertOklchToHex, defaultExportRegistry } from "convergence-ui";

defaultExportRegistry.register({
  id: "hex",
  label: "Hex list",
  export: ({ themes }) =>
    Object.entries(themes.light)
      .map(([key, color]) => `${key}: ${convertOklchToHex(color)}`)
      .join("\n"),
});
```

Import existing CSS variables. Tokens the source does not define keep their current values:

```ts
engine.import(`
  :root {
    --background: oklch(0.98 0 0);
    --foreground: oklch(0.14 0.01 260);
  }

  .dark {
    --background: oklch(0.10 0 0);
    --foreground: oklch(0.96 0 0);
  }
`);

engine.import(jsonSource, "json"); // or "auto" to detect the format
```

## Component overrides

Convergence can scope token overrides to individual components. Pick a component under Scope in the editor, or call `engine.setOklch(key, color, { mode, component })`:

```html
<button data-convergence-component="button">Save</button>
```

Use the helper to keep attribute naming consistent:

```ts
import { createComponentThemeAttributes } from "convergence-ui";

const attrs = createComponentThemeAttributes("button");
```

## Validation and QA

```ts
import {
  DEFAULT_THEME_DEFINITION,
  fixThemeContrast,
  scoreThemeAccessibility,
  validateThemeDefinition,
} from "convergence-ui/core";

const validation = validateThemeDefinition(DEFAULT_THEME_DEFINITION);
const report = scoreThemeAccessibility(DEFAULT_THEME_DEFINITION.themes.light);
const readable = fixThemeContrast(DEFAULT_THEME_DEFINITION.themes.light);
```

Validation checks theme structure and token shapes. Accessibility scoring reports contrast results for the main semantic foreground/background pairs. `fixThemeContrast` changes only the text colors that fail.

## Development

```bash
npm install
npm run check   # typecheck and tests
npm run build
```

To try a local build in a real app, see [LOCAL_TESTING.md](./LOCAL_TESTING.md).

## License

MIT
