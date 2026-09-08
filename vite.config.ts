/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import wasm from "vite-plugin-wasm";

export default defineConfig(({ command }) => ({
  plugins: [react(), wasm()],
  // Локально — корень; на GitHub Pages — подпапка репозитория.
  base: command === "serve" ? "/" : "/GalacticDelivery/",
  optimizeDeps: {
    exclude: ["@babylonjs/havok"],
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
}));
