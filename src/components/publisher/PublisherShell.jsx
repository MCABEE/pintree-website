"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { clearAuthSession } from "@/utils/auth";
import { fetchPublisherMe } from "@/utils/newsPublisher";

import ApplicationPending from "./ApplicationPending";
import ApplicationReviewView from "./application/ApplicationReviewView";
import MemberLogin from "./member-login/MemberLogin";
import PublicationHeader from "./PublicationHeader";
import { PublisherContext } from "./PublisherContext";
import PublisherSidebar from "./PublisherSidebar";
import PublisherTopBar from "./PublisherTopBar";
import MIcon from "./ui/MIcon";
import { ToastProvider } from "./ui/Toast";
import useDialogFocus from "./ui/useDialogFocus";

function ShellSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading your dashboard" className="min-h-screen bg-white">
      <div className="fixed top-0 left-0 right-0 h-[72px] bg-[#1b1b1b]" />
      <div className="pt-[72px] max-w-[1280px] mx-auto px-4 xl:px-0 animate-pulse">
        <div className="mt-4 h-[150px] sm:h-[210px] rounded-2xl bg-[#F0F0F0]" />
        <div className="flex items-end gap-5 -mt-10 sm:px-6 pb-6">
          <div className="w-[112px] h-[112px] sm:w-[140px] sm:h-[140px] rounded-[18px] bg-[#E5E5E5] border-4 border-white" />
          <div className="flex flex-col gap-2 pb-2">
            <div className="h-6 w-56 rounded bg-[#EDEDED]" />
            <div className="h-4 w-28 rounded bg-[#F0F0F0]" />
          </div>
        </div>
        <div className="flex gap-8 pt-6">
          <div className="hidden lg:flex flex-col gap-3 w-[280px]">
            {Array.from({ length: 10 }, (_, i) => (
              <div key={i} className="h-8 rounded-lg bg-[#F5F5F5]" />
            ))}
          </div>
          <div className="flex-1 flex flex-col gap-4">
            <div className="h-8 w-64 rounded bg-[#EDEDED]" />
            <div className="h-40 rounded-2xl bg-[#F5F5F5]" />
          </div>
        </div>
      </div>
    </div>
  );
}

function FullPageMessage({ icon, title, body, children }) {
  return (
    <main className="min-h-screen flex items-center justify-center bg-[#FBF9F8] px-4 font-jakarta">
      <div className="w-full max-w-md bg-white border border-[#E5E5E5] rounded-2xl p-8 text-center shadow-sm">
        <div className="mx-auto w-12 h-12 rounded-full bg-[#204654]/10 text-[#204654] flex items-center justify-center mb-4">
          <MIcon name={icon} size={24} />
        </div>
        <h1 className="text-[20px] font-bold text-[#131313]">{title}</h1>
        <p className="text-[14px] text-[#525252] mt-2 leading-relaxed">{body}</p>
        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">{children}</div>
      </div>
    </main>
  );
}

const primaryButton =
  "px-4 py-2 text-sm font-medium text-white bg-[#204654] hover:bg-[#183642] rounded-lg shadow-sm transition-colors cursor-pointer";
const secondaryButton =
  "px-4 py-2 text-sm font-medium text-[#404040] bg-white border border-[#D4D4D4] rounded-lg hover:bg-[#F5F5F5] transition-colors cursor-pointer";

/** Submitted but not approved: shown inside the dashboard frame, with the menu locked. */
const LOCKED_MENU_NOTES = {
  UNDER_REVIEW: "Your dashboard opens once your application is approved.",
  VERIFICATION_IN_PROGRESS: "Your dashboard opens once your application is approved.",
  ACTION_REQUIRED: "Your dashboard opens once your application is approved.",
  REJECTED: "The dashboard is only available to approved publications.",
};

function MobileDrawer({ open, onClose, lockedNote }) {
  const panelRef = useDialogFocus(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[55] lg:hidden" role="dialog" aria-modal="true" aria-label="Dashboard menu">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div
        ref={panelRef}
        tabIndex={-1}
        className="absolute left-0 top-0 bottom-0 w-[280px] bg-white p-4 overflow-y-auto shadow-xl outline-none"
      >
        <div className="flex justify-end mb-2">
          <button type="button" aria-label="Close menu" onClick={onClose} className="p-1 rounded-lg hover:bg-[#F5F5F5]">
            <MIcon name="close" size={20} />
          </button>
        </div>
        <PublisherSidebar onNavigate={onClose} lockedNote={lockedNote} />
      </div>
    </div>
  );
}

/**
 * Frame of every /publisher page: loads the publication (GET /news-media/me), sends logged-out
 * visitors to login, stops non-publisher accounts, holds back publishers until their application
 * is approved (its status shows inside the frame once it is submitted), asks who is using the
 * shared login, and lays out top bar, header and sidebar.
 */
export default function PublisherShell({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [state, setState] = useState({ status: "loading", me: null, error: "" });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const pathRef = useRef(pathname);
  pathRef.current = pathname;

  const load = useCallback(
    async ({ quiet = false } = {}) => {
      if (!quiet) setState((current) => ({ ...current, status: "loading", error: "" }));
      try {
        const me = await fetchPublisherMe();
        setState({ status: "ready", me, error: "" });
      } catch (error) {
        if (error.status === 401) {
          // Clear a revoked session first, or /login would send us straight back here.
          clearAuthSession();
          router.replace(`/login?redirect=${encodeURIComponent(pathRef.current || "/publisher")}`);
          return;
        }
        if (quiet) return;
        setState({ status: error.status === 403 ? "forbidden" : "error", me: null, error: error.message });
      }
    },
    [router],
  );

  useEffect(() => {
    load();
  }, [load]);

  const reloadMe = useCallback(() => load({ quiet: true }), [load]);
  const setActiveMember = useCallback((activeMember) => {
    setDrawerOpen(false);
    setState((current) => ({ ...current, me: { ...current.me, activeMember, memberRequired: !activeMember } }));
  }, []);
  const contextValue = useMemo(
    () => ({ me: state.me, reloadMe, setActiveMember }),
    [state.me, reloadMe, setActiveMember],
  );

  if (state.status === "loading") return <ShellSkeleton />;

  if (state.status === "forbidden") {
    return (
      <FullPageMessage
        icon="newspaper"
        title="This dashboard is for News & Media accounts"
        body="You're signed in with a personal Pintree account. Log in with your publication's account, or create one."
      >
        <Link href="/account" className={secondaryButton}>
          Go to my account
        </Link>
        <Link href="/onboarding/news-media" className={primaryButton}>
          Create a News & Media account
        </Link>
      </FullPageMessage>
    );
  }

  if (state.status === "error") {
    return (
      <FullPageMessage icon="cloud_off" title="We couldn't load your dashboard" body={state.error}>
        <button type="button" onClick={() => load()} className={primaryButton}>
          Try again
        </button>
      </FullPageMessage>
    );
  }

  // Only approved publishers get the dashboard (the API enforces the same rule).
  const lockedNote = LOCKED_MENU_NOTES[state.me?.applicationStatus];
  if (!lockedNote && state.me?.applicationStatus !== "APPROVED") {
    return <ApplicationPending me={state.me} />;
  }

  if (state.me.memberRequired) {
    return <MemberLogin me={state.me} onDone={setActiveMember} onSessionProblem={reloadMe} />;
  }

  return (
    <ToastProvider>
      <PublisherContext.Provider value={contextValue}>
        <div className="min-h-screen bg-white text-[#1b1c1c] font-jakarta">
          <PublisherTopBar onOpenMenu={() => setDrawerOpen(true)} />
          <MobileDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} lockedNote={lockedNote} />
          <div className="pt-[72px]">
            <PublicationHeader />
            <div className="max-w-[1280px] mx-auto flex items-start w-full px-4 xl:px-0">
              <aside className="hidden lg:block w-[280px] min-w-[280px] shrink-0 border-r border-[#cfc4c5] py-6 pr-4 self-stretch">
                <PublisherSidebar lockedNote={lockedNote} />
              </aside>
              <main className="flex-1 min-w-0 py-8 lg:pl-8">
                {lockedNote ? <ApplicationReviewView key={state.me.applicationStatus} /> : children}
              </main>
            </div>
          </div>
        </div>
      </PublisherContext.Provider>
    </ToastProvider>
  );
}
