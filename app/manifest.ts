import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "iBilim — Мектеп тапсырмалары",
    short_name: "iBilim",
    description: "Мектеп тапсырмаларын басқару платформасы",
    start_url: "/",
    display: "standalone",
    background_color: "#F8F7F2",
    theme_color: "#1E7A46",
    lang: "kk",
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
        src: "/icons/icon-maskable.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
