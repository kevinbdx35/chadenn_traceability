import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";

export default defineConfig({
  plugins: [react()],

  // Polyfills pour les packages VeChain/WalletConnect qui utilisent des globals Node.js
  define: {
    global: "globalThis",
    "process.env": {},
    "process.browser": true,
    "process.version": JSON.stringify(""),
  },

  resolve: {
    alias: {
      "@contracts": resolve(__dirname, "../artifacts/contracts"),
      // Polyfill Node.js 'buffer' pour le signer VeChain dans le navigateur
      buffer: "buffer/",
    },
  },

  server: {
    port: 5173,
  },
});
