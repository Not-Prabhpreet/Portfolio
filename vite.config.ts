import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Custom domain (prabh.lol) serves from root, so base = "/".
export default defineConfig({
  base: "/",
  plugins: [react()],
});
