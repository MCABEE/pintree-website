"use client";

import { APPLICATION_STATUS_LABELS, PUBLICATION_TYPE_LABELS, formatCompactNumber } from "@/utils/newsPublisher";

import { usePublisher } from "./PublisherContext";
import { initialsOf } from "./initials";
import MIcon from "./ui/MIcon";
import { useToast } from "./ui/Toast";

const STATUS_STYLES = {
  DRAFT: { pill: "bg-[#F5F5F5] text-[#525252] border-[#E5E5E5]", dot: "bg-[#A3A3A3]" },
  UNDER_REVIEW: { pill: "bg-[#FFF8E6] text-[#B45309] border-[#FDE68A]", dot: "bg-amber-500" },
  VERIFICATION_IN_PROGRESS: { pill: "bg-[#FFF8E6] text-[#B45309] border-[#FDE68A]", dot: "bg-amber-500" },
  ACTION_REQUIRED: { pill: "bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]", dot: "bg-[#EA580C]" },
  APPROVED: { pill: "bg-[#E8F5E9] text-[#2E7D32] border-[#C8E6C9]", dot: "bg-[#2E7D32]" },
  REJECTED: { pill: "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]", dot: "bg-[#DC2626]" },
};

const outlineButton =
  "inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#131313] bg-white border border-[#E5E5E5] rounded-lg hover:bg-neutral-50 hover:border-neutral-400 transition-colors shadow-sm cursor-pointer";

export default function PublicationHeader() {
  const { me } = usePublisher();
  const { showToast } = useToast();
  if (!me) return null;

  const name = me.publicationName || "Your publication";
  const status = me.applicationStatus;
  const statusStyle = STATUS_STYLES[status];
  const followers = Number(me.followersCount) || 0;
  const details = [PUBLICATION_TYPE_LABELS[me.publicationType], me.languageName].filter(Boolean);

  return (
    <section className="w-full bg-white border-b border-[#cfc4c5] font-jakarta">
      <div className="max-w-[1280px] mx-auto pt-4 px-4 xl:px-0">
        <div className="relative w-full h-[150px] sm:h-[210px] rounded-2xl overflow-hidden border border-[#cfc4c5] shadow-sm bg-gradient-to-br from-[#204654] via-[#2c5b6c] to-[#1b1b1b]">
          {me.coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={me.coverUrl} alt="" className="w-full h-full object-cover" />
          ) : null}
        </div>

        <div className="relative pb-6 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 -mt-10">
            <div className="flex flex-col sm:flex-row sm:items-end gap-5">
              <div className="w-[112px] h-[112px] sm:w-[140px] sm:h-[140px] rounded-[18px] bg-white shadow-md border-4 border-white shrink-0 overflow-hidden flex items-center justify-center ml-4 sm:ml-0">
                {me.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={me.logoUrl} alt={`${name} logo`} className="w-full h-full object-cover rounded-[14px]" />
                ) : (
                  <span className="w-full h-full rounded-[14px] bg-[#204654]/10 text-[#204654] text-[36px] font-bold flex items-center justify-center">
                    {initialsOf(name)}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1 pb-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-[22px] sm:text-[26px] font-bold text-[#131313] tracking-tight leading-tight">
                    {name}
                  </h1>
                  {me.isVerified ? (
                    <MIcon name="verified" size={22} className="text-[#204654]" />
                  ) : null}
                  {statusStyle ? (
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${statusStyle.pill}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
                      {APPLICATION_STATUS_LABELS[status]}
                    </span>
                  ) : null}
                </div>
                <div className="text-sm font-semibold text-[#131313]">
                  {formatCompactNumber(followers)} {followers === 1 ? "Follower" : "Followers"}
                </div>
                {details.length ? (
                  <div className="flex flex-wrap items-center gap-2 text-[13px] text-[#777777] font-medium">
                    {details.map((detail, index) => (
                      <span key={detail} className="flex items-center gap-2">
                        {index > 0 ? <span aria-hidden="true">•</span> : null}
                        {detail}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0 md:self-end pb-1">
              {!me.isVerified ? (
                <button
                  type="button"
                  className={outlineButton}
                  onClick={() => showToast("Publication verification is coming soon.", "info")}
                >
                  <MIcon name="verified_user" />
                  <span>Get Verified</span>
                </button>
              ) : null}
              <button
                type="button"
                className={outlineButton}
                onClick={() => showToast("Your public page is coming soon.", "info")}
              >
                <span>View Public Page</span>
                <MIcon name="open_in_new" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
