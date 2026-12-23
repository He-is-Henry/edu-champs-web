import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Only public, indexable pages belong here. Add new marketing pages (about, cohorts, blog…) as they exist.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/apply`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/showcase`, changeFrequency: "weekly", priority: 0.6 },
  ];
}
