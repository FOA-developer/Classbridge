import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ClassBridge",
    short_name: "ClassBridge",
    description: "Connecting Every Child to Better Learning",
    start_url: "/profiles",
    display: "standalone",
    background_color: "#fffdf9",
    theme_color: "#7a1f2b",
    icons: [
      { src: "/icons/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
