import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/admin", "/visit/", "/account", "/engineer", "/login", "/scan/", "/due/", "/gift/"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
