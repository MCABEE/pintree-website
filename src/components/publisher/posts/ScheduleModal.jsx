"use client";

import { useEffect, useState } from "react";

import MIcon from "../ui/MIcon";
import Modal from "../ui/Modal";
import { FieldError, inputClass, primaryButtonClass, secondaryButtonClass } from "./PostFormParts";
import {
  defaultScheduleSlot,
  formatDateLabel,
  formatTime12,
  to12Hour,
  to24Hour,
  zoneAbbreviation,
  zonedParts,
} from "./newsPostForm";

const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0"));
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, "0"));
const MIN_LEAD_MS = 5 * 60 * 1000;
const NO_ERRORS = {};

/**
 * "Schedule News Post": date (future only), 12-hour time, the publication's time zone (read-only,
 * from GET /me). `onConfirm({ date: 'YYYY-MM-DD', time: 'HH:mm' })` sends 24-hour time.
 * `errors` (`{ date, time, form }`) come back from the server.
 */
export default function ScheduleModal({ open, onClose, onConfirm, busy, errors = NO_ERRORS, timeZone, timeZoneLabel, timeZoneName, initial }) {
  const [date, setDate] = useState("");
  const [time, setTime] = useState({ hour: "09", minute: "00", period: "AM" });
  const [localErrors, setLocalErrors] = useState({});
  // Server errors stay until the publisher changes the date or time.
  const [serverErrors, setServerErrors] = useState(errors);
  useEffect(() => setServerErrors(errors), [errors]);

  useEffect(() => {
    if (!open) return;
    const slot = initial?.date && initial?.time ? initial : defaultScheduleSlot(timeZone);
    setDate(slot.date);
    const t = to12Hour(slot.time);
    // Snap to the 5-minute list; the server only needs HH:mm.
    t.minute = MINUTES.includes(t.minute) ? t.minute : String(Math.min(55, Math.ceil(Number(t.minute) / 5) * 5)).padStart(2, "0");
    setTime(t);
    setLocalErrors({});
    // Reset only when the modal opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const today = zonedParts(new Date(), timeZone).date;
  const time24 = to24Hour(time);
  const abbreviation = zoneAbbreviation(timeZoneName);
  const shownErrors = { ...serverErrors, ...Object.fromEntries(Object.entries(localErrors).filter(([, v]) => v)) };

  const confirm = () => {
    const next = {};
    if (!date) next.date = "Choose a publication date";
    else if (date < today) next.date = "Choose today or a future date";
    else {
      const earliest = zonedParts(new Date(Date.now() + MIN_LEAD_MS), timeZone);
      if (`${date} ${time24}` < `${earliest.date} ${earliest.time}`) next.time = "Choose a time at least 5 minutes from now";
    }
    setLocalErrors(next);
    if (Object.keys(next).length) return;
    onConfirm({ date, time: time24 });
  };

  const updateTime = (change) => {
    setTime((current) => ({ ...current, ...change }));
    setServerErrors({});
    setLocalErrors((e) => ({ ...e, time: "" }));
  };

  const selectClass = `${inputClass(Boolean(shownErrors.time))} h-11 px-2.5 cursor-pointer`;

  return (
    <Modal open={open} onClose={onClose} title="Schedule News Post" maxWidth={540} dismissible={!busy}>
      <p className="text-[13px] text-[#777777] mt-1">Choose when this news story should be published.</p>

      <div className="flex flex-col gap-5 mt-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="schedule-date" className="text-[13px] font-medium text-[#131313]">
              Publication Date <span className="text-[#EF4444]">*</span>
            </label>
            <div className="relative flex items-center w-full">
              <MIcon name="calendar_today" size={18} className="text-[#777777] absolute left-3 pointer-events-none" />
              <input
                id="schedule-date"
                type="date"
                data-autofocus
                value={date}
                min={today}
                disabled={busy}
                onChange={(event) => {
                  setDate(event.target.value);
                  setServerErrors({});
                  setLocalErrors((e) => ({ ...e, date: "" }));
                }}
                aria-invalid={Boolean(shownErrors.date) || undefined}
                className={`${inputClass(Boolean(shownErrors.date))} h-11 pl-10 pr-3`}
              />
            </div>
            {shownErrors.date ? <FieldError message={shownErrors.date} /> : <span className="text-[11px] text-[#777777]">Future dates only</span>}
          </div>

          <div className="flex flex-col gap-1.5">
            <span id="schedule-time-label" className="text-[13px] font-medium text-[#131313]">
              Publication Time <span className="text-[#EF4444]">*</span>
            </span>
            <div role="group" aria-labelledby="schedule-time-label" className="flex items-center gap-1.5">
              <select aria-label="Hour" value={time.hour} disabled={busy} onChange={(e) => updateTime({ hour: e.target.value })} className={selectClass}>
                {HOURS.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
              <span className="text-[#777777] font-semibold">:</span>
              <select aria-label="Minute" value={time.minute} disabled={busy} onChange={(e) => updateTime({ minute: e.target.value })} className={selectClass}>
                {MINUTES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <div className="flex rounded-lg border border-[#E5E5E5] overflow-hidden h-11 shrink-0" role="radiogroup" aria-label="AM or PM">
                {["AM", "PM"].map((period) => (
                  <button
                    key={period}
                    type="button"
                    role="radio"
                    aria-checked={time.period === period}
                    disabled={busy}
                    onClick={() => updateTime({ period })}
                    className={`px-2.5 text-[12px] font-semibold cursor-pointer transition-colors ${
                      time.period === period ? "bg-[#204654] text-white" : "bg-white text-[#525252] hover:bg-[#F5F5F5]"
                    }`}
                  >
                    {period}
                  </button>
                ))}
              </div>
            </div>
            {shownErrors.time ? <FieldError message={shownErrors.time} /> : <span className="text-[11px] text-[#777777]">12-hour format</span>}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium text-[#131313] flex items-center gap-1">
              Time Zone <MIcon name="lock" size={14} className="text-[#777777]" />
            </span>
            <span className="text-[11px] text-[#777777]">Set by publication account</span>
          </div>
          <div className="flex items-center gap-2.5 h-11 px-3.5 rounded-lg border border-[#E5E5E5] bg-[#F7F7F7] text-[13px]">
            <MIcon name="public" size={18} className="text-[#777777]" />
            <span className="font-medium text-[#131313]">{timeZoneLabel || timeZone}</span>
          </div>
        </div>

        <div className="rounded-xl border border-[#204654]/20 bg-[#204654]/[0.04] p-4 flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#204654] text-white flex items-center justify-center shrink-0">
            <MIcon name="verified" size={20} />
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[13px] font-semibold text-[#204654] leading-tight">
              Scheduled Publication: {date ? formatDateLabel(date) : "—"} at {formatTime12(time24)}
              {abbreviation ? ` (${abbreviation})` : ""}
            </span>
            <p className="text-[12px] text-[#525252] leading-relaxed">
              This news story will automatically be published to your Pintree feed at the scheduled time.
            </p>
          </div>
        </div>

        {shownErrors.form ? (
          <div role="alert" className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-[13px] text-[#B91C1C]">
            {shownErrors.form}
          </div>
        ) : null}
      </div>

      <div className="flex items-center justify-end gap-3 pt-4 mt-5 border-t border-[#E5E5E5]">
        <button type="button" onClick={onClose} disabled={busy} className={secondaryButtonClass}>
          Cancel
        </button>
        <button type="button" onClick={confirm} disabled={busy} className={primaryButtonClass}>
          <MIcon name={busy ? "progress_activity" : "schedule_send"} size={18} className={busy ? "animate-spin" : ""} />
          {busy ? "Scheduling…" : "Schedule Post"}
        </button>
      </div>
    </Modal>
  );
}
