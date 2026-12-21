import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

// Reports are not blocked here: crawlers must be able to read their noindex tag and social image.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
