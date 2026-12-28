"use client";

import Link from "next/link";

import MIcon from "../ui/MIcon";
import Modal from "../ui/Modal";
import { formatDateLabel, formatTime12 } from "./newsPostForm";

function Detail({ label, icon, children, muted }) {
  return (
    <div className="flex flex-col gap-1 text-left">
      <span className="text-[11px] font-medium text-[#777777] uppercase tracking-wider">{label}</span>
      <div className={`flex items-center gap-1.5 text-[13px] text-[#131313] ${muted ? "font-medium" : "font-semibold"}`}>
        {icon ? <MIcon name={icon} size={16} className={muted ? "text-[#777777]" : "text-[#204654]"} /> : null}
        {children}
      </div>
    </div>
  );
}

/** "Post Scheduled Successfully!" with the POST /posts/:id/schedule answer. */
export default function ScheduledSuccessModal({ result, onDone }) {
  const open = Boolean(result);
  return (
    <Modal open={open} onClose={onDone} maxWidth={540} labelledBy="scheduled-success-title">
      {result ? (
        <div className="flex flex-col items-center text-center pt-2">
          <div className="w-14 h-14 rounded-full bg-[#10B981]/10 text-[#10B981] flex items-center justify-center mb-4">
            <MIcon name="check_circle" size={34} />
          </div>
          <h3 id="scheduled-success-title" className="text-[20px] font-bold text-[#131313] tracking-tight">
            Post Scheduled Successfully!
          </h3>
          <p className="text-[14px] text-[#525252] leading-normal max-w-[380px] mt-1.5">
            Your news story has been successfully scheduled for publication.
          </p>

          <div className="w-full bg-[#F7F7F7] border border-[#E5E5E5] rounded-xl p-4 mt-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <Detail label="Publication Date" icon="calendar_today">
                {formatDateLabel(result.localDate)}
              </Detail>
              <Detail label="Publication Time" icon="schedule">
                {formatTime12(result.localTime)}
              </Detail>
              <Detail label="Time Zone" icon="public" muted>
                {result.timeZoneName || result.timeZone}
              </Detail>
              <Detail label="Post Status">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#204654]/10 text-[#204654] text-[12px] font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#204654]" />
                  Scheduled
                </span>
              </Detail>
            </div>
          </div>

          <div className="w-full rounded-lg border border-[#204654]/20 bg-[#204654]/[0.04] p-3 mt-4 flex items-start gap-2 text-left">
            <MIcon name="info" size={18} className="text-[#204654] shrink-0" />
            <p className="text-[12px] text-[#525252] leading-relaxed">
              Your news story will automatically be published to your Pintree feed at the scheduled date and time.
            </p>
          </div>

          <button
            type="button"
            data-autofocus
            onClick={onDone}
            className="w-full h-11 rounded-lg bg-[#204654] hover:bg-[#183641] text-white text-[14px] font-semibold mt-5 cursor-pointer transition-colors"
          >
            Done
          </button>
          <Link href="/publisher/scheduled" className="mt-3 text-[13px] font-medium text-[#204654] hover:underline">
            View scheduled posts
          </Link>
        </div>
      ) : null}
    </Modal>
  );
}
