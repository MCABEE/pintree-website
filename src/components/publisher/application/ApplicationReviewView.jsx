"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { clearAuthSession } from "@/utils/auth";
import { fetchPublisherApplication } from "@/utils/newsPublisher";

import { usePublisher } from "../PublisherContext";
import { secondaryButtonClass } from "../posts/PostFormParts";
import MIcon from "../ui/MIcon";
import { useToast } from "../ui/Toast";
import ActionRequiredView from "./ActionRequiredView";
import ApplicationDeclinedView from "./ApplicationDeclinedView";
import UnderReviewView, { isUnderReview } from "./UnderReviewView";

function Message({ icon, title, body, action, onAction }) {
  return (
    <div className="rounded-xl border border-[#E5E5E5] bg-white p-8 flex flex-col items-center text-center gap-3">
      <span className="w-12 h-12 rounded-full bg-[#204654]/10 text-[#204654] flex items-center justify-center">
        <MIcon name={icon} size={24} />
      </span>
      <h2 className="text-[18px] font-semibold text-[#131313]">{title}</h2>
      <p className="text-[14px] text-[#525252]">{body}</p>
      <button type="button" onClick={onAction} className={secondaryButtonClass}>
        {action}
      </button>
    </div>
  );
}

/**
 * Shown in place of every dashboard page while the application is being reviewed, waits on the
 * publisher (ACTION_REQUIRED) or was declined (REJECTED).
 */
export default function ApplicationReviewView() {
  const router = useRouter();
  const { me, reloadMe } = usePublisher();
  const { showToast } = useToast();
  const [state, setState] = useState({ status: "loading", application: null, error: "" });
  const requestId = useRef(0);

  /** A 401 ends the session: back to login. Returns true when handled. */
  const handleAuthError = useCallback(
    (error) => {
      if (error?.status !== 401) return false;
      clearAuthSession();
      router.replace(`/login?redirect=${encodeURIComponent("/publisher")}`);
      return true;
    },
    [router],
  );

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setState({ status: "loading", application: null, error: "" });
    try {
      const application = await fetchPublisherApplication();
      if (id === requestId.current) setState({ status: "ready", application, error: "" });
    } catch (error) {
      if (id !== requestId.current || handleAuthError(error)) return;
      setState({ status: "error", application: null, error: error.message });
    }
  }, [handleAuthError]);

  useEffect(() => {
    load();
  }, [load]);

  // The decision is made elsewhere, so look again when the person comes back to this tab.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") reloadMe();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [reloadMe]);

  const { application } = state;

  if (state.status === "loading") {
    return (
      <div aria-busy="true" aria-label="Loading your application" className="flex flex-col gap-6 animate-pulse">
        {[150, 260, 100].map((height) => (
          <div key={height} className="rounded-xl bg-[#F5F5F5]" style={{ height }} />
        ))}
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <Message icon="cloud_off" title="We couldn't load your application" body={state.error} action="Try again" onAction={load} />
    );
  }

  if (state.status === "ready" && application.status === "ACTION_REQUIRED" && application.actionRequired) {
    return (
      <ActionRequiredView
        // A new request starts with an empty popup.
        key={application.reviewedAt}
        application={application}
        timeZone={me?.timeZone}
        onAuthError={handleAuthError}
        onSubmitted={() => {
          setState({ status: "submitted", application, error: "" });
          reloadMe(); // moves on to the "under review" screen
        }}
        onOutdated={(message) => {
          showToast(message, "error");
          load();
          reloadMe();
        }}
      />
    );
  }

  if (state.status === "ready" && isUnderReview(application.status)) {
    return <UnderReviewView application={application} timeZone={me?.timeZone} />;
  }

  if (state.status === "ready" && application.status === "REJECTED") {
    return <ApplicationDeclinedView application={application} timeZone={me?.timeZone} />;
  }

  // Just submitted, or the status changed since the page opened; stays only if reloading it failed.
  return (
    <Message
      icon="hourglass_top"
      title={state.status === "submitted" ? "Your information was submitted" : "Your application status has changed"}
      body="Check the status to see what happens next."
      action="Check status"
      onAction={reloadMe}
    />
  );
}
