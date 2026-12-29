import MIcon from "../ui/MIcon";
import { formatChange, formatCount } from "./overviewText";

const cardClass = "w-full rounded-lg bg-white border border-[#cfc4c5] hover:border-[#1b1c1c] transition-colors flex flex-col";

/** `value`: undefined while loading, null when it could not be loaded. */
export function StatCard({ label, icon, value, hint }) {
  return (
    <div className={`${cardClass} p-6 gap-4`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[14px] leading-5 font-medium text-[#525252]">{label}</span>
        <MIcon name={icon} size={20} className="text-[#4c4546]" />
      </div>
      {value === undefined ? (
        <span aria-label="Loading" className="h-14 w-20 rounded bg-[#F0F0F0] animate-pulse" />
      ) : (
        <div className="flex flex-col gap-1">
          <span className="text-[30px] leading-9 font-semibold text-[#131313] tracking-[-0.02em]">{value ?? "—"}</span>
          <span className="text-[12px] leading-4 text-[#777777]">{value === null ? "Could not load" : hint}</span>
        </div>
      )}
    </div>
  );
}

/** One number of `section` (from useSection): `{ value, changePct }`, or nothing while it isn't counted yet. */
export function ReachCard({ label, icon, section, name, comparedWith }) {
  const stat = section.data?.[name];
  const emptyText = section.status === "error" ? "Could not load" : "No data yet";
  const tone = !stat ? "text-[#777777]" : stat.changePct < 0 ? "text-[#BA1A1A]" : "text-[#3f6372]";
  return (
    <div className={`${cardClass} p-4 gap-2`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] leading-[18px] font-medium text-[#525252]">{label}</span>
        <MIcon name={icon} className="text-[#4c4546]" />
      </div>
      {section.status === "loading" ? (
        <span aria-label="Loading" className="h-[30px] w-24 rounded bg-[#F0F0F0] animate-pulse" />
      ) : (
        <div className="flex flex-wrap items-baseline justify-between gap-x-2">
          <span className="text-[24px] leading-[30px] font-semibold text-[#131313] tracking-[-0.015em]">
            {stat ? formatCount(stat.value) : "—"}
          </span>
          <span className={`text-[12px] leading-4 font-medium ${tone}`}>
            {stat ? formatChange(stat.changePct, comparedWith) : emptyText}
          </span>
        </div>
      )}
    </div>
  );
}
