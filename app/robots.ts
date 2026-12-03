import type { MetadataRoute } from "next";
import { url } from "./seo";

export default function robots(): MetadataRoute.Robots {
  return {
    // «Mi cuenta» es personal (lleva un token en la URL): no se rastrea.
    rules: { userAgent: "*", allow: "/", disallow: "/mi-cuenta/" },
    sitemap: url("/sitemap.xml"),
  };
}
