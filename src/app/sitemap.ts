import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { getPublishedServices } from "@/data/services";
import { getPublishedAreas } from "@/data/areas";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = SITE_URL;
  const staticRoutes = [
    "",
    "/about",
    "/services",
    "/performance",
    "/mobile-workshop",
    "/van-shop",
    "/memberships",
    "/ai-bike-doctor",
    "/events",
    "/street-days",
    "/gift-cards",
    "/business",
    "/fleet-maintenance",
    "/workplace",
    "/areas",
    "/contact",
    "/book",
    "/faq",
    "/terms",
    "/passport",
    "/privacy",
  ];

  const entries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date("2026-12-22"),
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1.0 : 0.8,
  }));

  for (const service of getPublishedServices()) {
    entries.push({
      url: `${baseUrl}${service.routePath}`,
      lastModified: new Date("2026-12-22"),
      changeFrequency: "monthly",
      priority: 0.75,
    });
  }

  for (const area of getPublishedAreas()) {
    entries.push({
      url: `${baseUrl}/areas/${area.slug}`,
      lastModified: new Date("2026-12-22"),
      changeFrequency: "monthly",
      priority: 0.7,
    });
  }

  return entries;
}
