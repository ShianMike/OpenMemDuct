import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  server: { host: "127.0.0.1", port: 1420, strictPort: true },
  build: { target: "es2022" },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    restoreMocks: true,
    // The validation/ folder holds release-validation source copies with their
    // own (possibly broken) node_modules; only the app's own sources are tested.
    exclude: ["validation/**", "**/node_modules/**", "**/dist/**"],
  },
});
