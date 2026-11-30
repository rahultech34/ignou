import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "IGNOU - Distance Education & Online Programs",
    short_name: "IGNOU",
    description:
      "Official Guide & Student Portal for IGNOU Distance & Online Degrees, MBA, BCA, MCA, Hall Tickets, Assignment Status & eGyanKosh Study Material.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}
