import { SITE_URL } from "@/config/site";

// Private pages are not listed here: they carry a noindex tag, which Google can only see if it may crawl them.
export default function robots() {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
