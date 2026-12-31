/** Public address of the website. pintree.co redirects to www, so www is the one search engines should index. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.pintree.co"
).replace(/\/+$/, "");
