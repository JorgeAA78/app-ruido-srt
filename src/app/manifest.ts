import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "App Ruido Laboral · Protocolo Res. S.R.T. N° 85/12",
    short_name: "App Ruido SRT",
    description:
      "Sistema PWA de cálculo de ruido laboral, Protocolo Oficial Res. S.R.T. N° 85/12, herramientas acústicas y Agente IA Normativo para suscriptores Pro.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#f8fafc",
    theme_color: "#0f172a",
    lang: "es-AR",
    categories: ["productivity", "business", "utilities"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Grilla 1 y Cálculos",
        short_name: "Cálculos",
        url: "/?tab=hoja2",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Tabla Valores Límite",
        short_name: "Tabla dBA",
        url: "/?tab=herramientas",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Agente IA Normativo (Pro)",
        short_name: "Agente IA",
        url: "/?tab=agente",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
    ],
  };
}
