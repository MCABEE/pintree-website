const STATUSES = {
  DRAFT: ["Draft", "bg-[#F5F5F5] text-[#525252] border-[#E5E5E5]", "bg-[#A3A3A3]"],
  SCHEDULED: ["Scheduled", "bg-[#204654]/10 text-[#204654] border-[#204654]/20", "bg-[#204654]"],
  PUBLISHING: ["Publishing", "bg-[#204654]/10 text-[#204654] border-[#204654]/20", "bg-[#204654]"],
  PUBLISHED: ["Published", "bg-[#E8F5E9] text-[#2E7D32] border-[#C8E6C9]", "bg-[#2E7D32]"],
  FAILED: ["Failed", "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]", "bg-[#DC2626]"],
  REMOVED: ["Removed", "bg-[#FFF8E6] text-[#B45309] border-[#FDE68A]", "bg-[#D97706]"],
};

/** `removed`: published, but no longer in the feed. */
export default function PostStatusPill({ status, removed }) {
  const [label, tone, dot] = STATUSES[removed ? "REMOVED" : status] || STATUSES.DRAFT;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${tone}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  );
}
