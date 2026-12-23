import { defineConfig } from "vite";

export default defineConfig({
  server: {
    port: 3002,
    strictPort: true,
    proxy: {
      "/api": { target: "http://127.0.0.1:3003", changeOrigin: true },
    },
  },
  preview: { port: 3002, strictPort: true },
});