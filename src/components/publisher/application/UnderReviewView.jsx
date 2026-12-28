"use client";

import Link from "next/link";

import MIcon from "../ui/MIcon";
import ApplicationDetails, { closeButtonClass } from "./ApplicationDetails";

const COPY = {
  UNDER_REVIEW: {
    label: "Under Review",
    pill: "Application Under Review",
    icon: "schedule",
    title: "Your Application Is Under Review",
    progress:
      "Our team has received your organisation information and verification documents. Your application is currently awaiting review by the Pintree verification team.",
  },
  VERIFICATION_IN_PROGRESS: {
    label: "Verification in Progress",
    pill: "Verification in Progress",
    icon: "fact_check",
    title: "We’re Verifying Your Application",
    progress:
      "The Pintree verification team has started reviewing your application and is now checking your organisation information and verification documents.",
  },
};

const NEXT_STEPS = [
  {
    icon: "fact_check",
    title: "Application Review",
    body: "Our team will review your organisation details and submitted verification documents.",
  },
  {
    icon: "verified_user",
    title: "Verification Process",
    body: "We may contact you if any additional information or clarification is required.",
  },
  {
    icon: "notifications",
    title: "Review Outcome",
    body: "You will receive a notification once your application has been approved or a decision has been made.",
  },
];

export const isUnderReview = (status) => Object.hasOwn(COPY, status);

/** "Your Application Is Under Review": nothing to do but wait, so Close leaves and stays logged in. */
export default function UnderReviewView({ application, timeZone }) {
  const copy = COPY[application.status];

  return (
    <div className="flex flex-col w-full gap-6">
      <section className="w-full rounded-xl bg-[#F3F9FC] border border-[#DCECF4] p-6 flex items-start gap-4">
        <div className="w-10 h-10 rounded-lg bg-[#E1F0F7] flex items-center justify-center shrink-0">
          <MIcon name={copy.icon} size={22} className="text-[#0284C7]" />
        </div>
        <div className="flex flex-col items-start gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#E1F0F7] text-[#0369A1] border border-[#BAE6FD]">
            <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#0284C7]" />
            {copy.pill}
          </span>
          <h2 className="text-[22px] font-semibold text-[#131313] tracking-tight leading-tight">{copy.title}</h2>
          <div className="flex flex-col gap-2 text-[14px] text-[#4C4546] leading-relaxed">
            <p>Thank you for submitting your News &amp; Media account application.</p>
            <p>{copy.progress}</p>
            <p>We will notify you once the review is complete or if any additional information is required.</p>
          </div>
        </div>
      </section>

      <ApplicationDetails
        application={application}
        timeZone={timeZone}
        status={{ label: copy.label, className: "bg-[#E1F0F7] text-[#0369A1]" }}
      />

      <section className="w-full rounded-xl bg-white border border-[#E5E5E5] p-6 flex flex-col gap-4">
        <h2 className="text-[18px] font-semibold text-[#131313] tracking-tight">What Happens Next?</h2>
        <ul className="flex flex-col divide-y divide-[#E5E5E5]">
          {NEXT_STEPS.map(({ icon, title, body }) => (
            <li key={title} className="py-3.5 flex items-start gap-3">
              <MIcon name={icon} size={20} className="text-[#525252] shrink-0" />
              <div className="flex flex-col gap-0.5">
                <h3 className="text-[14px] font-semibold text-[#131313]">{title}</h3>
                <p className="text-[14px] text-[#525252] leading-relaxed">{body}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex items-center pt-2">
        <Link href="/" className={closeButtonClass}>
          Close
        </Link>
      </div>
    </div>
  );
}
