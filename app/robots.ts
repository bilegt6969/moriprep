import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/account",
          "/settings",
          "/verify",
          "/review",
          "/plan",
          "/copy-code",
          "/p/",
          // Design previews, not meant for search results.
          "/replica",
          "/mp-preview",
          "/home-preview",
        ],
      },
    ],
    sitemap: "https://www.moriprep.xyz/sitemap.xml",
  };
}
