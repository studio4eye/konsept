import type { MetadataRoute } from "next";
import { GUIDES } from "./guides/data";
const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
export default function sitemap(): MetadataRoute.Sitemap {
  const fixed = ["", "/draw", "/guides", "/about", "/contact", "/privacy", "/terms"].map((p) => ({ url: SITE + p }));
  const guides = GUIDES.map((g) => ({ url: `${SITE}/guides/${g.slug}`, lastModified: g.updated }));
  return [...fixed, ...guides];
}
