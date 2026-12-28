import { Suspense } from "react";

import CreateNewsPostView from "@/components/publisher/posts/CreateNewsPostView";

export const metadata = { title: "Create News Post" };

// CreateNewsPostView reads ?draft= (useSearchParams), so it must sit inside Suspense for the static build.
export default function CreateNewsPostPage() {
  return (
    <Suspense fallback={null}>
      <CreateNewsPostView />
    </Suspense>
  );
}
