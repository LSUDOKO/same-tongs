import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/kitchen", "/start", "/privacy"].map((path) => ({ url: `https://same-tongs.amplify.app${path}` }));
}
