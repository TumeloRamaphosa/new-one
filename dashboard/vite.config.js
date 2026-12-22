import { defineConfig } from "vite";

export default defineConfig({
  root: ".",
  base: process.env.VITE_BASE || "/",
  publicDir: "public",
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
  server: {
    port: 3010,
    proxy: {
      "/api": "http://127.0.0.1:3010",
    },
  },
});