import type { MetadataRoute } from "next";
import { PROVIDERS } from "@/lib/providers";

export const baseUrl = () => (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  const base = baseUrl();
  return [
    { url: `${base}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${base}/kuendigen`, changeFrequency: "monthly", priority: 0.9 },
    ...PROVIDERS.map((p) => ({ url: `${base}/kuendigen/${p.key}`, changeFrequency: "monthly" as const, priority: 0.8 })),
    { url: `${base}/pricing`, changeFrequency: "yearly", priority: 0.5 },
  ];
}
