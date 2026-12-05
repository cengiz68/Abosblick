import type { MetadataRoute } from "next";
import { baseUrl } from "./sitemap";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: ["/", "/kuendigen"], disallow: ["/api/", "/dashboard", "/contracts", "/settings", "/household", "/savings"] },
    sitemap: `${baseUrl()}/sitemap.xml`,
  };
}
