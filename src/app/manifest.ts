import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ShareBetter",
    short_name: "ShareBetter",
    description: "share it like you love them",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f5f6f8",
    theme_color: "#ffe14a",
    icons: [
      {
        src: "/sb-logo.jpg",
        sizes: "512x512",
        type: "image/jpeg",
        purpose: "any",
      },
    ],
    share_target: {
      action: "/share",
      method: "GET",
      params: {
        url: "url",
        title: "title",
        text: "text",
      },
    },
  };
}
