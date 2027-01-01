import type { MetadataRoute } from "next";

/** Lets crew put the app on their home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Crewledger",
    short_name: "Crewledger",
    description: "Expense tracking for charter yacht crews.",
    start_url: "/app",
    display: "standalone",
    background_color: "#0B1F3A",
    theme_color: "#0B1F3A",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "512x512", type: "image/png" },
    ],
  };
}
