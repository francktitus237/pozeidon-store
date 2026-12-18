import type { MetadataRoute } from "next";
import { getBaseUrl } from "@/lib/site";

// Dynamique : le domaine vient de NEXT_PUBLIC_SITE_URL au runtime —
// sinon Next fige l'URL de build (localhost) dans robots.txt.
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/gestion", "/compte"],
    },
    sitemap: `${getBaseUrl()}/sitemap.xml`,
  };
}
