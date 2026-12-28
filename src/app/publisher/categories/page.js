import { Suspense } from "react";

import CategoriesView from "@/components/publisher/categories/CategoriesView";

export const metadata = { title: "News Categories" };

// CategoriesView reads the URL (useSearchParams), so it must sit inside Suspense for the static build.
export default function PublisherCategoriesPage() {
  return (
    <Suspense fallback={null}>
      <CategoriesView />
    </Suspense>
  );
}
