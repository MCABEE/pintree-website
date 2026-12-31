import { PLACES_API_BASE } from "@/config/api";
import { SITE_URL } from "@/config/site";

export const revalidate = 3600;

const PAGES = [
  "",
  "/about",
  "/product",
  "/download",
  "/signup",
  "/get-started",
  "/faq",
  "/support",
  "/contact",
  "/newsroom",
  "/press-media",
  "/community-guidlines",
  "/privacy-policy",
  "/terms-of-service",
];

/** Articles published through the API. The local placeholder articles are left out on purpose. */
async function getPublished(path) {
  try {
    const res = await fetch(`${PLACES_API_BASE}${path}?page=1&limit=50`, {
      headers: { Accept: "application/json" },
      next: { revalidate },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return [];
    const json = await res.json();
    return (json.data?.articles || []).filter((article) => article.slug);
  } catch {
    return [];
  }
}

function toEntry(section) {
  return (article) => {
    const date = article.updatedAt || article.publishedAt;
    return {
      url: `${SITE_URL}/${section}/${encodeURIComponent(article.slug)}`,
      ...(date && { lastModified: date }),
    };
  };
}

export default async function sitemap() {
  const [news, support] = await Promise.all([
    getPublished("/news"),
    getPublished("/support"),
  ]);

  return [
    ...PAGES.map((path) => ({ url: `${SITE_URL}${path}` })),
    ...news.map(toEntry("newsroom")),
    ...support.map(toEntry("support")),
  ];
}
