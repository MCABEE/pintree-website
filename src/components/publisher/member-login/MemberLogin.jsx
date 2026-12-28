"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { clearAuthSession } from "@/utils/auth";
import { fetchLoginMembers, sendMemberCode } from "@/utils/newsPublisher";

import MIcon from "../ui/MIcon";
import CodeEntry from "./CodeEntry";
import MemberPicker from "./MemberPicker";

/**
 * "Who is using this account?": several people share one news login, so after the password each person
 * picks their name and enters the code sent to their own Pintree app.
 * `onDone(member)` opens the dashboard; `onSessionProblem()` runs when the login itself is no longer valid.
 */
export default function MemberLogin({ me, onDone, onSessionProblem }) {
  const router = useRouter();
  const [list, setList] = useState({ status: "loading", members: [], error: "" });
  // The last code sent: { member, challengeId, expiresInSeconds, resendAt }
  const [sent, setSent] = useState(null);
  const [entering, setEntering] = useState(false);
  const [sendingTo, setSendingTo] = useState("");
  const [pickError, setPickError] = useState("");
  const busy = useRef(false);

  /** The login ended (401) or the account may no longer open the dashboard (403): the shell decides what to show. */
  const checkSession = useCallback(
    (error) => {
      if (error.status === 401 || error.status === 403) onSessionProblem();
    },
    [onSessionProblem],
  );

  const loadMembers = useCallback(async () => {
    setList({ status: "loading", members: [], error: "" });
    try {
      const data = await fetchLoginMembers();
      setList({ status: "ready", members: data?.members ?? [], error: "" });
    } catch (error) {
      checkSession(error);
      setList({ status: "error", members: [], error: error.message });
    }
  }, [checkSession]);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  const send = useCallback(async (member) => {
    const data = await sendMemberCode(member.id);
    setSent({
      member,
      challengeId: data.challengeId,
      expiresInSeconds: data.expiresInSeconds,
      resendAt: Date.now() + data.resendCooldownSeconds * 1000,
    });
  }, []);

  const pick = async (member) => {
    if (busy.current) return;
    setPickError("");
    // Went back and picked the same person: their code is on its way, and a new one would be refused.
    if (sent?.member.id === member.id && Date.now() < sent.resendAt) {
      setEntering(true);
      return;
    }
    busy.current = true;
    setSendingTo(member.id);
    try {
      await send(member);
      setEntering(true);
    } catch (error) {
      checkSession(error);
      if (error.status === 404) await loadMembers();
      setPickError(error.message);
    } finally {
      busy.current = false;
      setSendingTo("");
    }
  };

  const logOut = () => {
    clearAuthSession();
    router.replace("/login");
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-6 bg-[#FBF9F8] px-4 py-10 font-jakarta">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/Group-1410097144.svg" alt="Pintree" className="h-7 w-auto object-contain" />
      <div className="w-full max-w-[460px] bg-white border border-[#E5E5E5] rounded-2xl p-6 sm:p-8 shadow-sm">
        {entering && sent ? (
          <CodeEntry
            sent={sent}
            onResend={() => send(sent.member)}
            onBack={() => setEntering(false)}
            onDone={onDone}
            onError={checkSession}
          />
        ) : (
          <MemberPicker
            publicationName={me?.publicationName}
            list={list}
            sendingTo={sendingTo}
            error={pickError}
            onPick={pick}
            onRetry={loadMembers}
          />
        )}
      </div>
      <button
        type="button"
        onClick={logOut}
        className="inline-flex items-center gap-1.5 px-3 py-2 text-[13px] font-medium text-[#525252] rounded-lg hover:bg-[#F0EEED] transition-colors cursor-pointer"
      >
        <MIcon name="logout" size={16} />
        Log out
      </button>
    </main>
  );
}
