import type { MetadataRoute } from "next";

// Keep well-behaved crawlers on public pages and off the API / signed-in areas,
// which are expensive (TMDB/IGDB calls, DB reads) and useless to index.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/profile", "/library", "/social", "/users/", "/login", "/forgot-password", "/reset-password", "/verify-email"],
      },
    ],
  };
}
