"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { clearAuthSession } from "@/utils/auth";
import { APPLICATION_STATUS_LABELS } from "@/utils/newsPublisher";

import MIcon from "./ui/MIcon";

const COPY = {
  UNDER_REVIEW: {
    icon: "hourglass_top",
    tone: "bg-[#FFF8E6] text-[#B45309] border-[#FDE68A]",
    title: "Your application is under review",
    body: "Our team is reviewing your publication. Your dashboard opens as soon as your account is approved.",
  },
  VERIFICATION_IN_PROGRESS: {
    icon: "fact_check",
    tone: "bg-[#FFF8E6] text-[#B45309] border-[#FDE68A]",
    title: "We're verifying your documents",
    body: "We're checking your documents and press credentials. Your dashboard opens as soon as your account is approved.",
  },
  DRAFT: {
    icon: "edit_note",
    tone: "bg-[#F5F5F5] text-[#525252] border-[#E5E5E5]",
    title: "Your application isn't submitted yet",
    body: "Finish and submit your application. Your dashboard opens once Pintree approves it.",
  },
};

const FALLBACK = {
  icon: "newspaper",
  tone: "bg-[#F5F5F5] text-[#525252] border-[#E5E5E5]",
  title: "No application found",
  body: "We couldn't find a News & Media application for this account. Start one to get your publisher dashboard.",
};

/**
 * Shown instead of the dashboard until the News & Media application is approved. ACTION_REQUIRED and
 * REJECTED have their own screens (application/ApplicationReviewView).
 */
export default function ApplicationPending({ me, onCheckAgain }) {
  const router = useRouter();
  const [checking, setChecking] = useState(false);
  const status = me?.applicationStatus;
  const copy = COPY[status] || FALLBACK;

  const checkAgain = async () => {
    setChecking(true);
    try {
      await onCheckAgain();
    } finally {
      setChecking(false);
    }
  };

  const logOut = () => {
    clearAuthSession();
    router.replace("/login");
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#FBF9F8] px-4 py-10 font-jakarta">
      <div className="w-full max-w-lg bg-white border border-[#E5E5E5] rounded-2xl p-8 shadow-sm">
        <div className={`w-12 h-12 rounded-full border flex items-center justify-center mb-4 ${copy.tone}`}>
          <MIcon name={copy.icon} size={24} />
        </div>

        {me?.publicationName ? (
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-[13px] font-semibold text-[#525252]">{me.publicationName}</span>
            {status ? (
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${copy.tone}`}>
                {APPLICATION_STATUS_LABELS[status] || status}
              </span>
            ) : null}
          </div>
        ) : null}

        <h1 className="text-[22px] font-bold text-[#131313] leading-snug">{copy.title}</h1>
        <p className="text-[14px] text-[#525252] mt-2 leading-relaxed">{copy.body}</p>
        {me?.applicationReferenceId ? (
          <p className="text-[13px] text-[#777777] mt-3">
            Application reference: <span className="font-medium text-[#131313]">{me.applicationReferenceId}</span>
          </p>
        ) : null}

        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <Link
            href="/onboarding/news-media"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#204654] hover:bg-[#183642] rounded-lg shadow-sm transition-colors"
          >
            {status ? "View Application Details" : "Start an Application"}
            <MIcon name="arrow_forward" size={16} />
          </Link>
          {status && status !== "DRAFT" ? (
            <button
              type="button"
              onClick={checkAgain}
              disabled={checking}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-[#404040] bg-white border border-[#D4D4D4] rounded-lg hover:bg-[#F5F5F5] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait"
            >
              <MIcon name="refresh" size={16} />
              {checking ? "Checking…" : "Check status"}
            </button>
          ) : null}
          <button
            type="button"
            onClick={logOut}
            className="sm:ml-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-[#BA1A1A] rounded-lg hover:bg-[#FEF2F2] transition-colors cursor-pointer"
          >
            <MIcon name="logout" size={16} />
            Log out
          </button>
        </div>
      </div>
    </main>
  );
}
