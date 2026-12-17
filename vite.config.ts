import fs from "node:fs";
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

function preserveDistGitkeep(): Plugin {
  return {
    name: "preserve-dist-gitkeep",
    closeBundle() {
      const distDir = path.resolve(__dirname, "dist");
      fs.mkdirSync(distDir, { recursive: true });
      fs.writeFileSync(path.join(distDir, ".gitkeep"), "");
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss(), preserveDistGitkeep()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    chunkSizeWarningLimit: 800,
  },
  server: {
    port: 3334,
    proxy: {
      "/api": {
        target: "http://localhost:3333",
        changeOrigin: true,
      },
      "/auth": {
        target: "http://localhost:3333",
        changeOrigin: true,
      },
      "/metrics": {
        target: "http://localhost:3333",
        changeOrigin: true,
      },
      "/healthz": {
        target: "http://localhost:3333",
        changeOrigin: true,
      },
      "/status": {
        target: "http://localhost:3333",
        changeOrigin: true,
      },
    },
  },
});
