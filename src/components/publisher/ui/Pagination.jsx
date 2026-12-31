const stepClass =
  "px-3 py-1.5 rounded-lg border border-[#E5E5E5] text-xs font-medium text-[#131313] hover:bg-[#F5F5F5] transition-colors cursor-pointer disabled:text-[#A3A3A3] disabled:bg-[#F5F5F5] disabled:cursor-not-allowed";

/** Page numbers around the current page: [1, "…", 4, 5, 6, "…", 12]. */
function pageWindow(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set([1, total, current - 1, current, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const result = [];
  sorted.forEach((page, index) => {
    if (index > 0 && page - sorted[index - 1] > 1) result.push(`gap-${page}`);
    result.push(page);
  });
  return result;
}

/** "Showing 1–10 of 24 posts" and the page buttons. `noun` is `[one, many]`. Nothing for an empty list. */
export default function Pagination({ page, pageSize, total, totalPages, noun, onChange }) {
  if (!total) return null;
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
      <span className="text-[13px] text-[#777777]">
        Showing{" "}
        <span className="font-medium text-[#131313]">
          {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)}
        </span>{" "}
        of <span className="font-medium text-[#131313]">{total}</span> {total === 1 ? noun[0] : noun[1]}
      </span>
      {totalPages > 1 ? (
        <nav aria-label="Pagination" className="flex flex-wrap items-center gap-1.5">
          <button type="button" disabled={page <= 1} onClick={() => onChange(page - 1)} className={stepClass}>
            Previous
          </button>
          {pageWindow(page, totalPages).map((item) =>
            typeof item === "string" ? (
              <span key={item} className="px-1.5 text-xs text-[#A3A3A3]">
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                aria-current={item === page ? "page" : undefined}
                onClick={() => item !== page && onChange(item)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  item === page
                    ? "bg-[#204654] text-white shadow-sm"
                    : "border border-[#E5E5E5] text-[#525252] hover:bg-[#F5F5F5]"
                }`}
              >
                {item}
              </button>
            ),
          )}
          <button type="button" disabled={page >= totalPages} onClick={() => onChange(page + 1)} className={stepClass}>
            Next
          </button>
        </nav>
      ) : null}
    </div>
  );
}
