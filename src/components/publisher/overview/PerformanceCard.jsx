"use client";

import { useCallback, useState } from "react";

import { fetchPerformance } from "@/utils/newsPublisher";

import PerformanceChart, { LINES } from "./PerformanceChart";
import SectionError from "./SectionError";
import { formatChange, formatCount, formatDuration } from "./overviewText";
import useSection from "./useSection";

const RANGES = [
  ["7d", "Last 7 Days"],
  ["30d", "Last 30 Days"],
  ["90d", "Last 90 Days"],
];

function Metric({ label, value, change, falling }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[13px] text-[#777777] font-medium">{label}</span>
      <div className="flex items-baseline gap-2">
        <span className="text-[26px] font-bold text-[#131313] tracking-tight leading-none">{value}</span>
        {change ? <span className={`text-xs font-semibold ${falling ? "text-[#BA1A1A]" : "text-[#16A34A]"}`}>{change}</span> : null}
      </div>
    </div>
  );
}

/** Total Reach, Total Clicks and Engagement (average reading time). `totals`: nothing while not counted yet. */
function Totals({ totals }) {
  const readChange = totals?.avgReadChangeSeconds;
  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
      <Metric
        label="Total Reach"
        value={totals ? formatCount(totals.reach) : "—"}
        change={formatChange(totals?.reachChangePct, "last period")}
        falling={totals?.reachChangePct < 0}
      />
      <Metric
        label="Total Clicks"
        value={totals ? formatCount(totals.clicks) : "—"}
        change={formatChange(totals?.clicksChangePct, "last period")}
        falling={totals?.clicksChangePct < 0}
      />
      <Metric
        label="Engagement"
        value={totals?.avgReadSeconds ? formatDuration(totals.avgReadSeconds) : "—"}
        change={typeof readChange === "number" ? `${readChange < 0 ? "−" : "+"}${formatDuration(Math.abs(readChange))} avg.` : ""}
        falling={readChange < 0}
      />
    </div>
  );
}

/** "News Performance": totals and a line chart for the chosen period. */
export default function PerformanceCard() {
  const [range, setRange] = useState("30d");
  const section = useSection(useCallback(() => fetchPerformance(range), [range]));
  const { data, status } = section;

  return (
    <section
      aria-labelledby="performance-title"
      className="w-full rounded-lg bg-white border border-[#E5E5E5] p-6 flex flex-col gap-6 shadow-sm"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="performance-title" className="text-[22px] font-semibold text-[#131313] tracking-tight leading-tight">
            News Performance
          </h2>
          <span className="text-[13px] text-[#525252] leading-relaxed">
            Track audience reach and article clicks across your published news.
          </span>
        </div>
        <div role="group" aria-label="Period" className="inline-flex items-center gap-1 bg-[#F5F5F5] p-1 rounded self-start sm:self-auto shrink-0">
          {RANGES.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={range === value}
              onClick={() => setRange(value)}
              className={`px-2.5 sm:px-3 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer border ${
                range === value ? "bg-white text-[#131313] border-[#E5E5E5] shadow-sm" : "border-transparent text-[#525252] hover:text-[#131313]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {status === "error" ? <SectionError section={section} /> : null}
      {status === "loading" ? (
        <div aria-busy="true" aria-label="Loading" className="h-[340px] rounded bg-[#F5F5F5] animate-pulse" />
      ) : null}
      {status === "ready" || status === "refreshing" ? (
        <div className={`flex flex-col gap-6 transition-opacity ${status === "refreshing" ? "opacity-60" : ""}`}>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#E5E5E5]">
            <Totals totals={data?.totals} />
            <div className="flex items-center gap-5 text-[13px] font-medium text-[#525252]">
              {LINES.map(({ key, label, color }) => (
                <span key={key} className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full shadow-sm" style={{ backgroundColor: color }} />
                  {label}
                </span>
              ))}
            </div>
          </div>
          <PerformanceChart key={data?.range} points={data?.points || []} />
        </div>
      ) : null}
    </section>
  );
}
