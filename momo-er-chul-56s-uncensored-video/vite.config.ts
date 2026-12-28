import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

export default defineConfig({
  plugins: [react()],
  server: { host: "0.0.0.0", port: 5198 },
  preview: { host: "0.0.0.0", port: 5199, allowedHosts: true },
  build: {
    rollupOptions: {
      input: {
        index: resolve(__dirname, "index.html"),
        render: resolve(__dirname, "render.html"),
        audio: resolve(__dirname, "audio.html"),
      },
    },
  },
});