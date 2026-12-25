import { FolderOpen, Layers, Palette, ShieldCheck, SwatchBook, Type, Upload } from "lucide-react";
import { ThemeKey } from "../../types";

export const COLOR_GROUPS: Array<{ name: string; description: string; keys: ThemeKey[] }> = [
  {
    name: "Brand",
    description: "Primary, secondary, and accent actions.",
    keys: [
      "primary",
      "primary-foreground",
      "secondary",
      "secondary-foreground",
      "accent",
      "accent-foreground",
    ],
  },
  {
    name: "Base",
    description: "Canvas and text tokens.",
    keys: ["background", "foreground", "muted", "muted-foreground"],
  },
  {
    name: "Surface",
    description: "Cards, forms, borders, rings, and alerts.",
    keys: [
      "card",
      "card-foreground",
      "popover",
      "popover-foreground",
      "border",
      "input",
      "ring",
      "destructive",
      "destructive-foreground",
    ],
  },
  {
    name: "Product",
    description: "Charts and sidebar surfaces.",
    keys: [
      "chart-1",
      "chart-2",
      "chart-3",
      "chart-4",
      "chart-5",
      "sidebar",
      "sidebar-foreground",
      "sidebar-primary",
      "sidebar-primary-foreground",
      "sidebar-accent",
      "sidebar-accent-foreground",
      "sidebar-border",
      "sidebar-ring",
    ],
  },
];

export const FONT_OPTIONS = {
  fontSans: [
    "Inter, sans-serif",
    "Poppins, sans-serif",
    "Roboto, sans-serif",
    "Open Sans, sans-serif",
    "Nunito, sans-serif",
    "Lato, sans-serif",
  ],
  fontSerif: [
    'Georgia, Cambria, "Times New Roman", Times, serif',
    "Merriweather, serif",
    '"Playfair Display", serif',
    "Lora, serif",
    "Garamond, serif",
  ],
  fontMono: [
    'Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
    '"JetBrains Mono", monospace',
    '"Fira Code", monospace',
    '"Source Code Pro", monospace',
    '"Cascadia Code", monospace',
  ],
};

export const GOOGLE_FONTS = new Set([
  "Inter",
  "Poppins",
  "Roboto",
  "Open Sans",
  "Nunito",
  "Lato",
  "Merriweather",
  "Playfair Display",
  "Lora",
  "JetBrains Mono",
  "Fira Code",
  "Source Code Pro",
  "Cascadia Code",
]);

export const TABS = [
  { id: "themes", label: "Themes", icon: SwatchBook },
  { id: "colors", label: "Colors", icon: Palette },
  { id: "typography", label: "Type", icon: Type },
  { id: "layout", label: "Layout", icon: Layers },
  { id: "accessibility", label: "QA", icon: ShieldCheck },
  { id: "import", label: "Import", icon: Upload },
  { id: "saved", label: "Saved", icon: FolderOpen },
] as const;

export type Tab = (typeof TABS)[number]["id"];
