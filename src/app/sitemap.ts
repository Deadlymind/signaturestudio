import type { MetadataRoute } from "next";
import { PAGES } from "@/shell/pages";
import { SITE } from "@/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map(({ href }) => ({ url: `${SITE.url}${href}`, changeFrequency: "monthly", priority: href === "/" ? 1 : 0.6 }));
}
