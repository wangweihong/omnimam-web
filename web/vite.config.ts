import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { taskCenterMockPlugin } from "./scripts/task-center-mock";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    ...(process.env.OMNIMAM_DISABLE_DEV_MOCK === "1" ? [] : [taskCenterMockPlugin()]),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
      "@omnimam/shared": path.resolve(__dirname, "src/shared")
    }
  },
  server: {
    port: 9990,
    proxy: {
      "/api/v1": {
        target: "http://127.0.0.1:8080",
        changeOrigin: true
      }
    }
  }
});
