"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { clearAuthSession } from "@/utils/auth";

import MIcon from "../ui/MIcon";
import { formatLongDate } from "./requestForm";

function Row({ label, children }) {
  return (
    <div className="py-3.5 grid grid-cols-1 sm:grid-cols-2 gap-1 sm:gap-2 sm:items-center">
      <dt className="text-[14px] font-medium text-[#525252]">{label}</dt>
      <dd className="text-[14px] font-semibold text-[#131313] break-words min-w-0">{children}</dd>
    </div>
  );
}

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

      <section className="w-full rounded-xl bg-white border border-[#E5E5E5] p-6 flex flex-col gap-4">
        <h2 className="text-[18px] font-semibold text-[#131313] tracking-tight">Application Details</h2>
        <dl className="flex flex-col divide-y divide-[#E5E5E5]">
          <Row label="Organisation">{application.publicationName || "—"}</Row>
          <Row label="Application Type">News &amp; Media Publisher</Row>
          <Row label="Application Submitted">{formatLongDate(application.submittedAt, timeZone)}</Row>
          <Row label="Decision Date">{formatLongDate(application.reviewedAt, timeZone)}</Row>
          <Row label="Application Status">
            <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#FEE2E2] text-[#B91C1C]">Declined</span>
          </Row>
        </dl>
      </section>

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
        <button
          type="button"
          onClick={close}
          className="px-5 py-2.5 text-[14px] font-medium rounded-lg border border-[#E5E5E5] bg-white text-black hover:bg-neutral-50 transition-colors cursor-pointer"
        >
          Close
        </button>
      </div>
    </div>
  );
}
