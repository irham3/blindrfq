import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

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

export default defineConfig({
  plugins: [react(), contentSecurityPolicy],
  build: {
    // The Zama SDK ships its TFHE and KMS WebAssembly as single base64 modules of about 1.75 MB.
    // They load in a worker and cannot be split, so the limit sits just above them.
    chunkSizeWarningLimit: 1800,
  },
});
