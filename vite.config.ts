import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// 輸出成單一 index.html，可直接放進 GitHub Pages
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss(), viteSingleFile()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  build: { outDir: process.env.OUT ?? "dist", emptyOutDir: !process.env.ENTRY, rollupOptions: process.env.ENTRY ? { input: process.env.ENTRY } : undefined },
});
