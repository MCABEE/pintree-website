import { formatLongDate } from "./requestForm";

function Row({ label, children }) {
  return (
    <div className="py-3.5 grid grid-cols-1 sm:grid-cols-2 gap-1 sm:gap-2 sm:items-center">
      <dt className="text-[14px] font-medium text-[#525252]">{label}</dt>
      <dd className="text-[14px] font-semibold text-[#131313] break-words min-w-0">{children}</dd>
    </div>
  );
}

export const closeButtonClass =
  "px-5 py-2.5 text-[14px] font-medium rounded-lg border border-[#E5E5E5] bg-white text-black hover:bg-neutral-50 transition-colors cursor-pointer";

/** "Application Details" card. `status`: { label, className } of the pill; `showDecision` adds the decision date. */
export default function ApplicationDetails({ application, timeZone, status, showDecision = false }) {
  return (
    <section className="w-full rounded-xl bg-white border border-[#E5E5E5] p-6 flex flex-col gap-4">
      <h2 className="text-[18px] font-semibold text-[#131313] tracking-tight">Application Details</h2>
      <dl className="flex flex-col divide-y divide-[#E5E5E5]">
        <Row label="Organisation">{application.publicationName || "—"}</Row>
        <Row label="Application Type">News &amp; Media Publisher</Row>
        <Row label="Application Submitted">{formatLongDate(application.submittedAt, timeZone)}</Row>
        {showDecision ? <Row label="Decision Date">{formatLongDate(application.reviewedAt, timeZone)}</Row> : null}
        <Row label="Application Status">
          <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${status.className}`}>
            {status.label}
          </span>
        </Row>
      </dl>
    </section>
  );
}
