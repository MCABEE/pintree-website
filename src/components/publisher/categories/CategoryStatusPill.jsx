export default function CategoryStatusPill({ status }) {
  const active = status === "ACTIVE";
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs border whitespace-nowrap ${
        active
          ? "font-semibold bg-[#E8F5E9] text-[#2E7D32] border-[#C8E6C9]"
          : "font-medium bg-[#F5F5F5] text-[#757575] border-[#E5E5E5]"
      }`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${active ? "bg-[#2E7D32]" : "bg-[#A3A3A3]"}`} />
      {active ? "Active" : "Inactive"}
    </span>
  );
}
