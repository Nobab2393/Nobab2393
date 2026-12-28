import path from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  server: { allowedHosts: true },
  preview: { allowedHosts: true },
  build: {
    rollupOptions: {
      input: {
        index: path.resolve(__dirname, "index.html"),
        render: path.resolve(__dirname, "render.html"),
        audio: path.resolve(__dirname, "audio.html"),
      },
    },
  },
});
