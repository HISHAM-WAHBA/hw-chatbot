import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/**
 * The widget is built as a self-contained IIFE bundle (`widget.js`).
 * React and all styles are bundled in, so host websites need no dependencies.
 */
export default defineConfig({
  plugins: [react()],
  build: {
    lib: {
      entry: "src/embed/index.ts",
      name: "HWChatbot",
      formats: ["iife"],
      fileName: () => "widget.js",
    },
    emptyOutDir: true,
    sourcemap: true,
  },
});
