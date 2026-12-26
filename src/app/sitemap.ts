import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/kitchen"].map((path) => ({ url: `https://same-tongs.amplify.app${path}` }));
}
