/** Dashboard sidebar. Items without a page yet are caught by app/publisher/[...rest] ("Coming soon"). */
export const PUBLISHER_NAV = [
  {
    section: "Overview",
    items: [{ label: "Dashboard", href: "/publisher", icon: "dashboard" }],
  },
  {
    section: "Publishing",
    items: [
      { label: "Create News Post", href: "/publisher/posts/new", icon: "post_add" },
      { label: "News Posts", href: "/publisher/posts", icon: "newspaper" },
      { label: "News Series", href: "/publisher/series", icon: "layers" },
      { label: "Scheduled Posts", href: "/publisher/scheduled", icon: "schedule" },
      { label: "Categories", href: "/publisher/categories", icon: "folder" },
      { label: "Media Library", href: "/publisher/media-library", icon: "photo_library" },
    ],
  },
  {
    section: "Insights",
    items: [{ label: "Analytics & Insights", href: "/publisher/analytics", icon: "analytics" }],
  },
  {
    section: "Publication",
    items: [
      { label: "Public Page", href: "/publisher/public-page", icon: "web" },
      { label: "Contact Information", href: "/publisher/contact-information", icon: "contact_mail" },
      { label: "Organisation Information", href: "/publisher/organisation-information", icon: "apartment" },
      { label: "Media Information", href: "/publisher/media-information", icon: "cell_tower" },
    ],
  },
  {
    section: "Access Management",
    items: [
      { label: "Page Roles", href: "/publisher/page-roles", icon: "group" },
      { label: "Ownership", href: "/publisher/ownership", icon: "admin_panel_settings" },
    ],
  },
  {
    section: "Account",
    items: [
      { label: "Notifications", href: "/publisher/notifications", icon: "notifications" },
      { label: "Activity Log", href: "/publisher/activity-log", icon: "history" },
      { label: "Settings", href: "/publisher/settings", icon: "settings" },
    ],
  },
];

const ALL_ITEMS = PUBLISHER_NAV.flatMap((group) => group.items);

/** The item for a path: the longest matching href, so /publisher/posts/new is not "News Posts". */
export function findNavItem(pathname) {
  const path = (pathname || "").replace(/\/+$/, "") || "/";
  let best = null;
  for (const item of ALL_ITEMS) {
    const matches = item.href === "/publisher" ? path === "/publisher" : path === item.href || path.startsWith(`${item.href}/`);
    if (matches && (!best || item.href.length > best.href.length)) best = item;
  }
  return best;
}
