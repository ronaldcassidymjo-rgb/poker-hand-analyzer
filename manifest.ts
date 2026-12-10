import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Poker Hand Analyzer",
    short_name: "Poker Review",
    description: "Post-hand poker review",
    start_url: "/",
    display: "standalone",
    background_color: "#090d14",
    theme_color: "#090d14",
    icons: []
  };
}
