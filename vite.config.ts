import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => ({
  // GitHub Pages serves the app from a repo subpath. Read through `loadEnv`
  // rather than `process.env` so the config stays typed by `vite/client` alone.
  base: loadEnv(mode, ".", "BASE_PATH").BASE_PATH ?? "/",
  plugins: [react(), tailwindcss()],
  // Takumi ships its wasm binary through a `?url` import that esbuild's
  // dep pre-bundling cannot rewrite.
  optimizeDeps: { exclude: ["takumi-js", "@takumi-rs/wasm"] },
}));
