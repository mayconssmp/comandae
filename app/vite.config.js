import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

const proxyApi = {
  "/api": {
    target: "http://127.0.0.1:3000",
    changeOrigin: true,
  },
};

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg"],

      manifest: {
        id: "/",
        name: "Comandaê",
        short_name: "Comandaê",
        description: "Sistema de gerenciamento de comandas e pagamentos.",
        theme_color: "#f5eee3",
        background_color: "#f5eee3",
        display: "standalone",
        orientation: "portrait",
        start_url: "/",
        scope: "/",
        lang: "pt-BR",
        icons: [
          {
            src: "/favicon.svg",
            sizes: "any",
            type: "image/svg+xml",
            purpose: "any",
          },
        ],
      },
    }),
  ],

  server: {
    proxy: proxyApi,
  },

  preview: {
    proxy: proxyApi,
  },
});
