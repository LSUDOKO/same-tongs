import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/kitchen", "/privacy"].map((path) => ({ url: `https://same-tongs.amplify.app${path}` }));
}
