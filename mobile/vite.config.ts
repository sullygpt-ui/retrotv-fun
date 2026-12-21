import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const here = import.meta.dirname;
const shared = resolve(here, "../src");

/**
 * The iOS app's web bundle.
 *
 * It is the same React game as the site — components and lib come straight out
 * of ../src — with three modules swapped for versions that work without a
 * server behind them, and the affiliate tiles removed. Everything else about
 * the app (tabs, offline frames, reminders) lives in app/src.
 *
 * Alias order matters: Vite tries the array in order, so the three specific
 * module swaps have to come before the general `@/` prefix.
 */
export default defineConfig({
  root: here,
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      // No affiliate links in the app: Amazon Associates doesn't cover apps,
      // and a store listing is a worse place for them than a web page.
      { find: "@/components/AdSlot", replacement: resolve(here, "src/shims/AdSlot.tsx") },
      // /api/reveal doesn't exist here — the answers ship with the app.
      { find: "@/lib/reveal", replacement: resolve(here, "src/reveal.ts") },
      // Native share sheet instead of Web Share, which WKWebView mishandles.
      { find: "@/lib/share", replacement: resolve(here, "src/share.ts") },
      { find: /^@\//, replacement: `${shared}/` },
    ],
  },
  server: {
    // The shared components, and scripts/shows.json behind them, sit outside
    // this root, so `vite dev` has to be allowed to read the repo.
    fs: { allow: [resolve(here, "..")] },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    // WKWebView on the oldest iOS we support (16) handles modern syntax; this
    // only stops Vite from transpiling further than it needs to.
    target: "safari16",
  },
});
