"use client";

import { useState } from "react";

import MIcon from "../ui/MIcon";
import UpdateInformationModal from "./UpdateInformationModal";
import { formatLongDate } from "./requestForm";

function Fact({ label, children, tone = "text-[#131313]" }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-[12px] font-medium text-[#777777] uppercase tracking-wider">{label}</dt>
      <dd className={`text-[15px] font-semibold ${tone}`}>{children}</dd>
    </div>
  );
}

/** "We Need a Few More Details": what the reviewer asked for, and the popup to provide it. */
export default function ActionRequiredView({ application, timeZone, onSubmitted, onOutdated, onAuthError }) {
  const [open, setOpen] = useState(false);
  const { items, notes } = application.actionRequired;

  return (
    <div className="flex flex-col w-full gap-6">
      <section className="w-full rounded-xl bg-[#FFFBEB] border border-[#FDE68A] p-6 flex items-start gap-4">
        <div className="w-10 h-10 rounded-lg bg-[#FEF3C7] border border-[#FDE68A] flex items-center justify-center shrink-0 mt-0.5">
          <MIcon name="info" size={20} className="text-[#B45309]" />
        </div>
        <div className="flex flex-col items-start gap-2 min-w-0">
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]">
            Additional Information Required
          </span>
          <h2 className="text-[24px] font-semibold text-[#131313] tracking-tight leading-tight">We Need a Few More Details</h2>
          <p className="text-[14px] text-[#4C4546] leading-relaxed max-w-3xl">
            Our verification team has reviewed your News &amp; Media account application. To complete the verification
            process, we need some additional information and/or documents from your organisation. Please review the details
            requested below and submit the required information to continue the verification process.
          </p>
        </div>
      </section>

      <section className="w-full rounded-xl bg-white border border-[#E5E5E5] p-6 flex flex-col gap-4">
        <h2 className="text-[18px] font-semibold text-[#131313] tracking-tight">Information Requested by Pintree</h2>
        <p className="text-[14px] text-[#525252] leading-relaxed">
          To proceed with your News &amp; Media account verification, our team requires some additional information from your
          organisation. Please review the following requests and provide the necessary details.
        </p>
        <ul className="flex flex-col divide-y divide-[#E5E5E5] border border-[#E5E5E5] rounded-xl overflow-hidden">
          {items.map((item) => (
            <li key={item.id} className="p-4 flex items-start gap-3.5">
              <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-black shrink-0 mt-2" />
              <span className="text-[15px] font-semibold text-[#131313] leading-snug break-words min-w-0">{item.title}</span>
            </li>
          ))}
        </ul>
        {notes ? (
          <div className="rounded-xl bg-[#F7F7F7] p-4 flex flex-col gap-1">
            <h3 className="text-[13px] font-semibold text-[#131313]">Note from our team</h3>
            <p className="text-[14px] text-[#525252] leading-relaxed whitespace-pre-line break-words">{notes}</p>
          </div>
        ) : null}
      </section>

      <dl className="w-full rounded-xl bg-white border border-[#E5E5E5] p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
        <Fact label="Application Status" tone="text-[#B45309]">
          Additional Information Required
        </Fact>
        <Fact label="Submitted On">{formatLongDate(application.submittedAt, timeZone)}</Fact>
        <Fact label="Last Updated">{formatLongDate(application.reviewedAt, timeZone)}</Fact>
      </dl>

      <div className="flex flex-col items-start gap-3 pt-2">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-lg bg-black text-white text-[14px] font-semibold hover:bg-[#1b1b1b] transition-colors cursor-pointer"
        >
          Update Information
          <MIcon name="arrow_forward" size={18} />
        </button>
        <p className="text-[13px] text-[#525252] leading-relaxed">
          Once you submit the requested information, our verification team will review your application again.
        </p>
      </div>

      <UpdateInformationModal
        open={open}
        onClose={() => setOpen(false)}
        application={application}
        onSubmitted={onSubmitted}
        onOutdated={onOutdated}
        onAuthError={onAuthError}
      />
    </div>
  );
}
