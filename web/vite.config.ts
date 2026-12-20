import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  build: {
    // The Zama SDK ships its TFHE and KMS WebAssembly as single base64 modules of about 1.75 MB.
    // They load in a worker and cannot be split, so the limit sits just above them.
    chunkSizeWarningLimit: 1800,
  },
});
