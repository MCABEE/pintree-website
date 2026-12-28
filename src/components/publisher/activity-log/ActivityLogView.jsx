"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { fetchActivity } from "@/utils/newsPublisher";

import MemberAvatar from "../MemberAvatar";
import { usePublisher } from "../PublisherContext";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "../posts/PostFormParts";
import MIcon from "../ui/MIcon";
import { ACTIVITY_TYPES, describe, formatWhen, groupByDay } from "./activityText";

const EMPTY = { status: "loading", items: [], nextCursor: null, error: "" };

function Entry({ entry, timeZone }) {
  const { icon, text, warning, device } = describe(entry, timeZone);
  const time = new Date(entry.createdAt).toLocaleTimeString("en-GB", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone,
  });
  return (
    <li className={`flex items-start gap-3 px-4 py-3.5 ${warning ? "bg-[#FEF2F2]" : ""}`}>
      <span className="relative shrink-0">
        {entry.by ? (
          <MemberAvatar name={entry.by.name} photoUrl={entry.by.photoUrl} className="w-10 h-10 text-[13px]" />
        ) : (
          <span className="w-10 h-10 rounded-full bg-[#F5F5F5] text-[#777777] flex items-center justify-center">
            <MIcon name="person_off" size={20} />
          </span>
        )}
        <span
          className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full border border-[#E5E5E5] bg-white flex items-center justify-center ${
            warning ? "text-[#BA1A1A]" : "text-[#204654]"
          }`}
        >
          <MIcon name={icon} size={13} />
        </span>
      </span>
      <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:justify-between gap-x-4 gap-y-0.5">
        <p className={`text-[14px] leading-relaxed break-words min-w-0 ${warning ? "text-[#BA1A1A]" : "text-[#525252]"}`}>
          <span className={`font-bold ${warning ? "" : "text-[#131313]"}`}>{entry.by?.name ?? "Unknown person"}</span>{" "}
          {text}
          {device ? <span className="block text-[12px] text-[#777777]">{device}</span> : null}
        </p>
        <time
          dateTime={entry.createdAt}
          title={formatWhen(entry.createdAt, timeZone)}
          className="text-[12px] text-[#777777] whitespace-nowrap sm:pt-0.5"
        >
          {time}
        </time>
      </div>
    </li>
  );
}

function Filter({ id, label, value, onChange, allLabel, options }) {
  return (
    <div className="flex flex-col gap-1.5 flex-1 sm:max-w-[240px]">
      <label htmlFor={id} className="text-[12px] font-medium text-[#525252]">
        {label}
      </label>
      <div className="relative flex items-center">
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`${inputClass(false)} h-10 px-3 pr-9 appearance-none cursor-pointer`}
        >
          <option value="">{allLabel}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <MIcon name="expand_more" size={20} className="text-[#777777] absolute right-2.5 pointer-events-none" />
      </div>
    </div>
  );
}

/** Activity Log: who used this news account and what they did, newest first. */
export default function ActivityLogView() {
  const { me, reloadMe } = usePublisher();
  const timeZone = me?.timeZone;
  const [filters, setFilters] = useState({ memberId: "", type: "" });
  const [log, setLog] = useState(EMPTY);
  // Kept while a new filter loads, so the filters don't disappear and come back.
  const [view, setView] = useState({ scope: null, people: [] });
  const [older, setOlder] = useState({ busy: false, error: "" });
  const latest = useRef(0);

  const onError = useCallback(
    (error) => {
      // 401: back to login. 403: nobody is confirmed any more. /me shows which.
      if (error.status === 401 || error.status === 403) reloadMe();
    },
    [reloadMe],
  );

  const load = useCallback(async () => {
    const id = ++latest.current;
    setLog(EMPTY);
    setOlder({ busy: false, error: "" });
    try {
      const { items, nextCursor, scope, people } = await fetchActivity(filters);
      if (id !== latest.current) return;
      setLog({ status: "ready", items, nextCursor, error: "" });
      setView({ scope, people });
    } catch (error) {
      if (id !== latest.current) return;
      onError(error);
      setLog({ ...EMPTY, status: "error", error: error.message });
    }
  }, [filters, onError]);

  useEffect(() => {
    load();
  }, [load]);

  const loadOlder = async () => {
    if (older.busy) return;
    const id = latest.current;
    setOlder({ busy: true, error: "" });
    try {
      const page = await fetchActivity({ ...filters, cursor: log.nextCursor });
      if (id !== latest.current) return; // the filter changed meanwhile
      setLog((current) => {
        // A double click can ask for the same page twice.
        const shown = new Set(current.items.map((item) => item.id));
        const added = page.items.filter((item) => !shown.has(item.id));
        return { ...current, items: [...current.items, ...added], nextCursor: page.nextCursor };
      });
      setOlder({ busy: false, error: "" });
    } catch (error) {
      if (id !== latest.current) return;
      onError(error);
      setOlder({ busy: false, error: error.message });
    }
  };

  const groups = useMemo(() => groupByDay(log.items, timeZone), [log.items, timeZone]);
  const filtered = Boolean(filters.memberId || filters.type);
  const setFilter = (name) => (value) => setFilters((current) => ({ ...current, [name]: value }));

  return (
    <div className="flex flex-col w-full gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-[26px] sm:text-[30px] font-bold text-[#131313] tracking-tight leading-tight">Activity Log</h1>
        <p className="text-[14px] text-[#525252] leading-normal max-w-xl">
          {view.scope === "OWN"
            ? "What you did in this news account. The owner and admins can see everyone’s activity."
            : "Who used this news account, and what they did."}
        </p>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-end gap-3">
        {view.scope === "ALL" ? (
          <Filter
            id="activity-person"
            label="Person"
            allLabel="Everyone"
            value={filters.memberId}
            onChange={setFilter("memberId")}
            options={view.people.map(({ id, name }) => ({ value: id, label: name }))}
          />
        ) : null}
        <Filter
          id="activity-type"
          label="Activity"
          allLabel="All activity"
          value={filters.type}
          onChange={setFilter("type")}
          options={ACTIVITY_TYPES}
        />
        <button
          type="button"
          onClick={load}
          disabled={log.status === "loading"}
          className={`${secondaryButtonClass} sm:ml-auto flex items-center justify-center gap-2`}
        >
          <MIcon name="refresh" />
          Refresh
        </button>
      </div>

      {log.status === "loading" ? (
        <div aria-busy="true" aria-label="Loading activity" className="flex flex-col gap-3 animate-pulse">
          {[0, 1, 2, 3, 4].map((row) => (
            <div key={row} className="h-[60px] rounded-2xl bg-[#F5F5F5]" />
          ))}
        </div>
      ) : null}

      {log.status === "error" ? (
        <div className="rounded-2xl border border-[#E5E5E5] py-12 px-4 text-center">
          <p role="alert" className="text-[14px] text-[#BA1A1A]">
            {log.error}
          </p>
          <button type="button" onClick={load} className={`${primaryButtonClass} mt-4 mx-auto`}>
            Try again
          </button>
        </div>
      ) : null}

      {log.status === "ready" && log.items.length === 0 ? (
        <div className="rounded-2xl border border-[#E5E5E5] py-12 px-4 text-center">
          <p className="text-[14px] font-semibold text-[#131313]">
            {filtered ? "No activity matches these filters." : "No activity yet."}
          </p>
          {filtered ? (
            <button
              type="button"
              onClick={() => setFilters({ memberId: "", type: "" })}
              className={`${secondaryButtonClass} mt-4`}
            >
              Clear filters
            </button>
          ) : null}
        </div>
      ) : null}

      {groups.map(({ day, label, entries }) => (
        <section key={day} aria-labelledby={`day-${day}`}>
          <h2 id={`day-${day}`} className="text-[13px] font-semibold text-[#525252] mb-2">
            {label}
          </h2>
          <ul className="rounded-2xl bg-white border border-[#E5E5E5] shadow-sm overflow-hidden divide-y divide-[#E5E5E5]">
            {entries.map((entry) => (
              <Entry key={entry.id} entry={entry} timeZone={timeZone} />
            ))}
          </ul>
        </section>
      ))}

      {log.status === "ready" && log.nextCursor ? (
        <div className="flex flex-col items-center gap-2">
          {older.error ? (
            <p role="alert" className="text-[13px] text-[#BA1A1A]">
              {older.error}
            </p>
          ) : null}
          <button type="button" onClick={loadOlder} disabled={older.busy} className={secondaryButtonClass}>
            {older.busy ? "Loading…" : "Load older activity"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
