import { defineConfig } from "tsup";

export default defineConfig({
  // `core` has no "use client" directive, so it also works in server components.
  entry: { index: "src/index.ts", core: "src/core/index.ts" },
  format: ["cjs", "esm"],
  dts: true,
  sourcemap: true,
  clean: true,
  target: "es2022",
  minify: true,
});
