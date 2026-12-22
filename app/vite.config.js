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
      includeAssets: ["favicon.png"],

      manifest: {
        id: "/",
        name: "Comandaê",
        short_name: "Comandaê",
        description: "Sistema de gerenciamento de comandas e pagamentos.",
        theme_color: "#38332F",
        background_color: "#C9BFB3",
        display: "standalone",
        orientation: "portrait",
        start_url: "/",
        scope: "/",
        lang: "pt-BR",
        icons: [
          {
            src: "/favicon.png",
            sizes: "any",
            type: "image/png",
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
