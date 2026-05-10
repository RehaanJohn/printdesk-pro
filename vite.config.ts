// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths, cloudflare (build-only),
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... } }) if needed.
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import type { Plugin } from "vite";

function tanstackPreviewEntryShim(): Plugin {
  return {
    name: "printdesk-preview-entry-shim",
    apply: "build",
    closeBundle() {
      const serverOutput = join(process.cwd(), "dist", "server");
      const cloudflareEntry = join(serverOutput, "index.js");
      const tanstackPreviewEntry = join(serverOutput, "server.js");

      if (!existsSync(cloudflareEntry) || existsSync(tanstackPreviewEntry)) return;

      writeFileSync(
        tanstackPreviewEntry,
        'import worker from "./index.js";\n\nexport default worker;\n',
      );
    },
  };
}

// Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
// @cloudflare/vite-plugin builds from this — wrangler.jsonc main alone is insufficient.
export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
  },
  vite: {
    plugins: [tanstackPreviewEntryShim()],
  },
});
