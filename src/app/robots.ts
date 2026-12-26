import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/mine", "/reset", "/pass"] }, sitemap: "https://same-tongs.amplify.app/sitemap.xml" };
}
