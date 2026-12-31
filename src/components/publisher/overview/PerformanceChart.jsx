"use client";

import { useState } from "react";

import { formatCompactNumber } from "@/utils/newsPublisher";

import { formatChartDate, formatCount } from "./overviewText";

export const LINES = [
  { key: "reach", label: "Reach", color: "#204654", width: 2.5, fill: 0.15 },
  { key: "clicks", label: "Clicks", color: "#80B9D0", width: 2, fill: 0.2 },
];
// Drawing area: 800 × 240, with the plot between y = 10 and y = 230.
const WIDTH = 800;
const HEIGHT = 240;
const TOP = 10;
const BOTTOM = 230;
const GRID = [0, 1, 2, 3, 4];
const gridY = (index) => TOP + (index * (BOTTOM - TOP)) / 4;

/** A round number at or above the highest point that splits into four whole steps. */
function axisMax(points) {
  const highest = Math.max(4, ...points.flatMap((p) => [p.reach, p.clicks]));
  const unit = 10 ** Math.floor(Math.log10(highest));
  const step = [1, 2, 4, 5, 6, 8, 10].find((s) => s * unit >= highest && Number.isInteger((s * unit) / 4));
  return (step || 12) * unit;
}

const xOf = (index, count) => (count > 1 ? (index / (count - 1)) * WIDTH : WIDTH / 2);

/** A smooth line that never goes above or below its points (it is level at every peak and dip). */
function linePath(points) {
  const slopes = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]));
  const tangent = (i) => {
    const before = slopes[i - 1] ?? slopes[i];
    const after = slopes[i] ?? before;
    return before * after > 0 ? (2 * before * after) / (before + after) : 0;
  };
  return points
    .map(([x, y], i) => {
      if (!i) return `M ${x} ${y}`;
      const [px, py] = points[i - 1];
      const third = (x - px) / 3;
      return `C ${px + third} ${py + tangent(i - 1) * third} ${x - third} ${y - tangent(i) * third} ${x} ${y}`;
    })
    .join(" ");
}

/** Up to five evenly spread points, first and last included: these get dots and a date label. */
const tickIndexes = (count) =>
  count <= 5 ? Array.from({ length: count }, (_, i) => i) : GRID.map((i) => Math.round((i * (count - 1)) / 4));

/** @param {{points: {date: string, reach: number, clicks: number}[]}} props  oldest first; empty: "No data yet" */
export default function PerformanceChart({ points }) {
  const [active, setActive] = useState(null); // index of the point under the pointer
  const hasData = points.length > 0;
  const max = axisMax(points);
  const yOf = (value) => BOTTOM - (value / max) * (BOTTOM - TOP);
  const leftOf = (index) => (xOf(index, points.length) / WIDTH) * 100;
  const ticks = tickIndexes(points.length);
  const current = points[active];
  const dots = current && !ticks.includes(active) ? [...ticks, active] : ticks;

  const onPointer = (event) => {
    if (!hasData) return;
    const box = event.currentTarget.getBoundingClientRect();
    const share = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
    setActive(Math.round(share * (points.length - 1)));
  };
  const onKeyDown = (event) => {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!move || !hasData) return;
    event.preventDefault();
    setActive((index) => Math.min(points.length - 1, Math.max(0, (index ?? points.length) + move)));
  };

  return (
    <div className="w-full">
      <div className="flex w-full gap-3">
        <div aria-hidden="true" className="relative h-[240px] shrink-0 w-8 text-[11px] font-medium text-[#A3A3A3] select-none">
          {(hasData ? GRID : [4]).map((i) => (
            <span key={i} className="absolute right-0 -translate-y-1/2" style={{ top: gridY(i) }}>
              {formatCompactNumber(max * (1 - i / 4)).toLowerCase()}
            </span>
          ))}
        </div>

        <div
          role="group"
          tabIndex={hasData ? 0 : undefined}
          aria-label={hasData ? "Reach and clicks chart. Use the left and right arrow keys to read each point." : undefined}
          data-chart
          className="relative flex-1 min-w-0 h-[240px] rounded outline-offset-4"
          onPointerMove={onPointer}
          onPointerDown={onPointer}
          onPointerLeave={() => setActive(null)}
          onKeyDown={onKeyDown}
          onBlur={() => setActive(null)}
        >
          <svg
            aria-hidden="true"
            className="w-full h-full overflow-visible"
            preserveAspectRatio="none"
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          >
            {GRID.map((i) => (
              <line key={i} x1="0" x2={WIDTH} y1={gridY(i)} y2={gridY(i)} stroke="#E5E5E5" strokeDasharray={i < 4 ? "4 4" : undefined} />
            ))}
            {hasData
              ? LINES.map(({ key, color, width, fill }) => {
                  const line = linePath(points.map((p, i) => [xOf(i, points.length), yOf(p[key])]));
                  return (
                    <g key={key}>
                      <linearGradient id={`performance-${key}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={color} stopOpacity={fill} />
                        <stop offset="100%" stopColor={color} stopOpacity="0" />
                      </linearGradient>
                      <path d={`${line} L ${WIDTH} ${BOTTOM} L 0 ${BOTTOM} Z`} fill={`url(#performance-${key})`} />
                      <path d={line} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                    </g>
                  );
                })
              : null}
          </svg>

          {/* The guide, dots and tooltip are HTML: the drawing is stretched to the card's width. */}
          {current ? (
            <span
              className="absolute border-l border-dashed border-[#777777] opacity-70 pointer-events-none"
              style={{ left: `${leftOf(active)}%`, top: TOP, height: BOTTOM - TOP }}
            />
          ) : null}
          {dots.flatMap((index) =>
            LINES.map(({ key, color }) => (
              <span
                key={`${key}-${index}`}
                className="absolute w-2 h-2 rounded-full border-[1.5px] border-white -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                style={{ left: `${leftOf(index)}%`, top: yOf(points[index][key]), backgroundColor: color }}
              />
            )),
          )}
          {current ? (
            <div
              role="status"
              className="absolute w-[136px] pointer-events-none bg-[#131313] text-white text-xs px-3 py-2 rounded shadow-lg z-20 flex flex-col gap-1"
              style={{
                left: `clamp(0px, calc(${leftOf(active)}% - 68px), calc(100% - 136px))`,
                top: yOf(Math.max(current.reach, current.clicks)) - 12,
                transform: "translateY(-100%)",
              }}
            >
              <span className="text-[11px] text-[#A3A3A3] font-medium border-b border-white/10 pb-0.5">{formatChartDate(current.date)}</span>
              {LINES.map(({ key, label, color }) => (
                <span key={key} className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full ring-1 ring-white/40" style={{ backgroundColor: color }} />
                    {label}:
                  </span>
                  <span className="font-semibold">{formatCount(current[key])}</span>
                </span>
              ))}
            </div>
          ) : null}

          {hasData ? null : (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
              <p className="bg-white px-3 text-[14px] font-medium text-[#131313]">No data yet</p>
              <p className="bg-white px-3 text-[13px] text-[#777777]">Reach and clicks show here once readers’ activity is counted.</p>
            </div>
          )}
        </div>
      </div>

      {hasData ? (
        <div aria-hidden="true" className="flex items-center justify-between text-[12px] font-medium text-[#777777] pt-3 pl-11">
          {ticks.map((index) => (
            <span key={index}>{formatChartDate(points[index].date)}</span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
