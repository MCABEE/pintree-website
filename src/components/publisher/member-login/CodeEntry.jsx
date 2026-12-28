"use client";

import { useEffect, useRef, useState } from "react";

import { verifyMemberCode } from "@/utils/newsPublisher";

import MemberAvatar from "../MemberAvatar";
import MIcon from "../ui/MIcon";

const CODE_LENGTH = 6;

const secondsUntil = (time) => Math.max(0, Math.ceil((time - Date.now()) / 1000));

export default function CodeEntry({ sent, onResend, onBack, onDone, onError }) {
  const { member, challengeId, expiresInSeconds, resendAt } = sent;
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(""); // "" | "verify" | "resend"
  const [wait, setWait] = useState(() => secondsUntil(resendAt));
  const inputRef = useRef(null);
  const working = useRef(false);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    setWait(secondsUntil(resendAt));
    const timer = setInterval(() => {
      const left = secondsUntil(resendAt);
      setWait(left);
      if (left === 0) clearInterval(timer);
    }, 500);
    return () => clearInterval(timer);
  }, [resendAt]);

  const verify = async (value) => {
    if (working.current) return;
    if (value.length !== CODE_LENGTH) {
      setError(`Enter the ${CODE_LENGTH}-digit code.`);
      inputRef.current?.focus();
      return;
    }
    working.current = true;
    setBusy("verify");
    setError("");
    setNotice("");
    try {
      const data = await verifyMemberCode(challengeId, value);
      onDone(data.activeMember);
    } catch (failure) {
      onError(failure);
      setError(failure.message);
      // Keep the code after a connection problem, so it can be sent again.
      if (failure.status >= 400 && failure.status < 500) setCode("");
      inputRef.current?.focus();
    } finally {
      working.current = false;
      setBusy("");
    }
  };

  const resend = async () => {
    if (working.current) return;
    working.current = true;
    setBusy("resend");
    setError("");
    setNotice("");
    try {
      await onResend();
      setCode("");
      setNotice("We sent a new code. The old one no longer works.");
      inputRef.current?.focus();
    } catch (failure) {
      onError(failure);
      setError(failure.message);
    } finally {
      working.current = false;
      setBusy("");
    }
  };

  const onChange = (event) => {
    const value = event.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH);
    setCode(value);
    setError("");
    if (value.length === CODE_LENGTH && value !== code) verify(value);
  };

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        verify(code);
      }}
    >
      <button
        type="button"
        onClick={onBack}
        disabled={Boolean(busy)}
        className="-ml-1 mb-4 inline-flex items-center gap-1 rounded-lg px-1 py-1 text-[13px] font-medium text-[#525252] hover:text-[#131313] cursor-pointer disabled:opacity-50"
      >
        <MIcon name="arrow_back" size={16} />
        Choose another person
      </button>

      <div className="flex items-center gap-3">
        <MemberAvatar name={member.name} photoUrl={member.photoUrl} />
        <h1 className="min-w-0 break-words text-[20px] font-bold text-[#131313] leading-snug">
          Enter the code for {member.name}
        </h1>
      </div>
      <p id="member-code-help" className="text-[14px] text-[#525252] mt-3 leading-relaxed">
        Open the Pintree app with your own account and look in Notifications. The code works for{" "}
        {Math.round(expiresInSeconds / 60)} minutes.
      </p>

      <label htmlFor="member-code" className="block mt-5 mb-1.5 text-[13px] font-semibold text-[#131313]">
        {CODE_LENGTH}-digit code
      </label>
      <input
        ref={inputRef}
        id="member-code"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        value={code}
        onChange={onChange}
        readOnly={busy === "verify"}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? "member-code-error member-code-help" : "member-code-help"}
        className={`w-full h-14 rounded-xl border bg-white text-center text-[24px] font-semibold tracking-[0.4em] text-[#131313] outline-none focus:ring-2 focus:ring-[#204654]/30 ${
          error ? "border-[#BA1A1A]" : "border-[#D4D4D4] focus:border-[#204654]"
        }`}
      />
      {error ? (
        <p id="member-code-error" role="alert" className="mt-2 text-[13px] text-[#BA1A1A]">
          {error}
        </p>
      ) : null}
      <p role="status" className={notice ? "mt-2 text-[13px] text-[#15803D]" : "sr-only"}>
        {notice}
      </p>

      <button
        type="submit"
        disabled={Boolean(busy)}
        className="mt-5 w-full h-11 rounded-lg bg-[#204654] text-[14px] font-semibold text-white shadow-sm hover:bg-[#183642] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait"
      >
        {busy === "verify" ? "Checking…" : "Continue"}
      </button>

      <p className="mt-4 text-center text-[13px] text-[#525252]">
        Didn&apos;t get it?{" "}
        {wait > 0 ? (
          <span className="text-[#777777]">Send a new code in {wait}s</span>
        ) : (
          <button
            type="button"
            onClick={resend}
            disabled={Boolean(busy)}
            className="font-semibold text-[#204654] hover:underline cursor-pointer disabled:opacity-60"
          >
            {busy === "resend" ? "Sending…" : "Send a new code"}
          </button>
        )}
      </p>
    </form>
  );
}
