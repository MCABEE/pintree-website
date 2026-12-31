import { Suspense } from "react";

import NewsPostsView from "@/components/publisher/posts-list/NewsPostsView";

export const metadata = { title: "Scheduled Posts" };

// NewsPostsView reads the URL (useSearchParams), so it must sit inside Suspense for the static build.
export default function ScheduledPostsPage() {
  return (
    <Suspense fallback={null}>
      <NewsPostsView scheduledOnly />
    </Suspense>
  );
}
