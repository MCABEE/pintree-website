"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { clearAuthSession } from "@/utils/auth";

import MIcon from "../ui/MIcon";
import ApplicationDetails, { closeButtonClass } from "./ApplicationDetails";

/** "Your Application Was Not Approved": the decision is final, so the only actions are support and Close. */
export default function ApplicationDeclinedView({ application, timeZone }) {
  const router = useRouter();

  const close = () => {
    clearAuthSession();
    router.replace("/");
  };

  return (
    <div className="flex flex-col w-full gap-6">
      <section className="w-full rounded-xl bg-[#FFF5F5] border border-[#FECACA] p-6 flex items-start gap-4">
        <div className="w-10 h-10 rounded-lg bg-[#FEE2E2] flex items-center justify-center shrink-0">
          <MIcon name="error" size={22} className="text-[#DC2626]" />
        </div>
        <div className="flex flex-col items-start gap-2 min-w-0">
          <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#FEE2E2] text-[#B91C1C] border border-[#FECACA]">
            Application Declined
          </span>
          <h2 className="text-[22px] font-semibold text-[#131313] tracking-tight leading-tight">
            Your Application Was Not Approved
          </h2>
          <div className="flex flex-col gap-2 text-[14px] text-[#4C4546] leading-relaxed">
            <p>Thank you for applying for a Pintree News &amp; Media account.</p>
            <p>
              After reviewing your organisation information and submitted documents, we are unable to approve your
              application at this time.
            </p>
            <p>Your News &amp; Media account has not been approved for publishing on Pintree.</p>
          </div>
        </div>
      </section>

      <ApplicationDetails
        application={application}
        timeZone={timeZone}
        status={{ label: "Declined", className: "bg-[#FEE2E2] text-[#B91C1C]" }}
        showDecision
      />

      <section className="w-full rounded-xl bg-white border border-[#E5E5E5] p-6 flex flex-col gap-3">
        <h2 className="text-[18px] font-semibold text-[#131313] tracking-tight">Reason for Decision</h2>
        <p className="text-[14px] text-[#131313] leading-relaxed whitespace-pre-line break-words">
          {application.rejection?.reason || "Contact Pintree Support for the reason for this decision."}
        </p>
        <p className="text-[13px] text-[#777777] leading-relaxed">
          If you believe this decision was made in error, you may contact{" "}
          <Link href="/support/contact" className="text-[#204654] font-medium underline underline-offset-2">
            Pintree Support
          </Link>{" "}
          for clarification.
        </p>
      </section>

      <div className="flex items-center pt-2">
        <button type="button" onClick={close} className={closeButtonClass}>
          Close
        </button>
      </div>
    </div>
  );
}
