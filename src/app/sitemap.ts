import type { MetadataRoute } from "next";

import { appUrl } from "@/lib/app-url";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/signup", "/login"].map((path) => ({
    url: new URL(path, appUrl).href,
  }));
}
