import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { createServer, defineConfig, type Plugin } from "vite";

// Production only: the dev server needs inline scripts that this policy forbids.
// The Zama SDK runs WebAssembly in a blob worker and talks to its relayer and RPCs over HTTPS.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval' blob:",
  "worker-src 'self' blob:",
  "connect-src 'self' https: data: blob:",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const contentSecurityPolicy: Plugin = {
  name: "content-security-policy",
  apply: "build",
  transformIndexHtml: () => [
    { tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: csp }, injectTo: "head-prepend" },
  ],
};

/** Puts the page text into the built HTML, so it reads without JavaScript. The browser then takes over. */
const prerender: Plugin = {
  name: "prerender",
  apply: "build",
  transformIndexHtml: {
    order: "post", // the built file names exist only now
    async handler(page, { path, bundle }) {
      if (!page.includes('<div id="root"></div>')) return page;
      const server = await createServer({
        configFile: false,
        mode: "production", // reads the contract addresses in .env.production
        plugins: [react()],
        appType: "custom",
        logLevel: "error",
        server: { middlewareMode: true, ws: false, hmr: false },
      });
      try {
        const { pages } = await server.ssrLoadModule("/src/prerender.tsx");
        let text: string = pages[path]();
        for (const file of Object.values(bundle ?? {})) {
          if (file.type !== "asset") continue;
          for (const source of file.originalFileNames) text = text.replaceAll(`/${source}`, `/${file.fileName}`);
        }
        return page.replace('<div id="root"></div>', () => `<div id="root">${text}</div>`);
      } finally {
        await server.close();
      }
    },
  },
};

export default defineConfig({
  plugins: [react(), contentSecurityPolicy, prerender],
  resolve: {
    alias: ["node:url", "node:worker_threads"].map((find) => ({
      find,
      replacement: fileURLToPath(new URL("src/lib/nodeOnly.ts", import.meta.url)),
    })),
  },
  worker: { format: "es" },
  build: {
    assetsInlineLimit: 0, // the policy above does not allow data: fonts
    rollupOptions: { input: ["index.html", "app.html", "docs.html", "404.html"] },
    // The Zama SDK ships its TFHE and KMS WebAssembly as single base64 modules of about 1.75 MB.
    // They load in a worker and cannot be split, so the limit sits just above them.
    chunkSizeWarningLimit: 1800,
  },
});
