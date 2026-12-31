"use client";

import { useState } from "react";

import MIcon from "../ui/MIcon";
import { KEYWORDS_MAX, addKeyword } from "./newsPostForm";

export const inputClass = (hasError) =>
  `w-full rounded-lg border bg-white text-[14px] text-[#131313] placeholder:text-[#A3A3A3] outline-none transition-colors focus:ring-2 focus:ring-[#204654]/15 ${
    hasError ? "border-[#DC2626] focus:border-[#DC2626]" : "border-[#E5E5E5] focus:border-[#204654]"
  }`;

export const secondaryButtonClass =
  "h-10 px-4 rounded-lg border border-[#E5E5E5] bg-white hover:bg-[#F7F7F7] text-[13px] font-medium text-[#131313] transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed";

export const primaryButtonClass =
  "h-10 px-5 rounded-lg bg-[#204654] hover:bg-[#183641] text-[13px] font-semibold text-white transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-60 disabled:cursor-not-allowed";

/** How the article's own tags look, in the editor and when reading it. */
export const articleTextClass =
  "[&_h2]:text-[18px] [&_h2]:font-semibold [&_h2]:my-2 [&_h3]:text-[16px] [&_h3]:font-semibold [&_p]:my-1.5 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_blockquote]:border-l-4 [&_blockquote]:border-[#204654]/30 [&_blockquote]:pl-3 [&_blockquote]:text-[#525252] [&_blockquote]:italic [&_a]:text-[#204654] [&_a]:underline [&_img]:max-w-full [&_img]:rounded-lg [&_img]:my-2 text-[14px] text-[#131313] leading-relaxed";

/** Numbered composer card: "01 Choose Post Format". */
export function SectionCard({ number, title, children, id }) {
  return (
    <section id={id} className="rounded-xl bg-white border border-[#E5E5E5] p-6 flex flex-col gap-5 shadow-sm">
      <div className="flex items-center gap-2.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#204654]/[0.08] text-[#204654]">
          {number}
        </span>
        <h2 className="text-[18px] font-semibold text-[#202020]">{title}</h2>
      </div>
      {children}
    </section>
  );
}

export function FieldLabel({ htmlFor, children, required, hint, id }) {
  return (
    <label id={id} htmlFor={htmlFor} className="text-[13px] font-medium text-[#131313]">
      {children}
      {required ? <span className="text-[#EF4444]"> *</span> : null}
      {hint ? <span className="text-[12px] text-[#777777] font-normal"> {hint}</span> : null}
    </label>
  );
}

/** Field error with an id, so the input can point at it with aria-describedby. */
export function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <span id={id} role="alert" className="text-[12px] text-[#DC2626] flex items-center gap-1">
      <MIcon name="error" size={14} />
      {message}
    </span>
  );
}

/** "12 / 80 characters" that turns red at the limit, with the design's "Maximum character limit reached." */
export function CharCounter({ value, max }) {
  const length = value.length;
  const atLimit = length >= max;
  return (
    <div className="flex items-center justify-between gap-2">
      <span className={`text-[11px] font-medium text-[#DC2626] ${atLimit ? "" : "invisible"}`}>
        Maximum character limit reached.
      </span>
      <span className={`text-[12px] ${atLimit ? "text-[#DC2626]" : "text-[#777777]"}`}>
        {length} / {max} characters
      </span>
    </div>
  );
}

/** Two-up choice card used by Post Format, Publishing Arrangement and Read Mode. */
export function ChoiceCard({ selected, onSelect, icon, title, description, compact = false, disabled }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onSelect}
      className={`text-left rounded-xl transition-all cursor-pointer flex gap-3 h-full disabled:cursor-not-allowed disabled:opacity-60 ${
        compact ? "p-3.5 items-center" : "p-4 flex-col"
      } ${
        selected
          ? "border-2 border-[#204654] bg-[#204654]/[0.04]"
          : "border border-[#E5E5E5] bg-white hover:border-[#A3A3A3]"
      }`}
    >
      {compact ? (
        <>
          <MIcon name={icon} size={20} className={selected ? "text-[#204654]" : "text-[#525252]"} />
          <span className="flex flex-col">
            <span className="text-[14px] font-semibold text-[#131313]">{title}</span>
            <span className="text-[12px] text-[#525252]">{description}</span>
          </span>
        </>
      ) : (
        <>
          <span className="flex items-center justify-between w-full">
            <span
              className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                selected ? "bg-[#204654] text-white" : "bg-[#F5F5F5] text-[#131313]"
              }`}
            >
              <MIcon name={icon} size={20} />
            </span>
            <span
              className={`w-4 h-4 rounded-full bg-white ${selected ? "border-4 border-[#204654]" : "border border-[#D4D4D4]"}`}
            />
          </span>
          <span className="flex flex-col gap-1">
            <span className="text-[15px] font-semibold text-[#131313]">{title}</span>
            <span className="text-[12px] text-[#525252] leading-relaxed">{description}</span>
          </span>
        </>
      )}
    </button>
  );
}

/**
 * Keyword chips with an input: Enter or comma adds, Backspace on an empty input removes the last.
 * `variant="boxed"` puts chips and input in one bordered box (Create Series modal).
 */
export function KeywordInput({ id, value, onChange, disabled, variant = "inline", placeholder }) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const full = value.length >= KEYWORDS_MAX;

  const commit = () => {
    const result = addKeyword(value, draft);
    setError(result.error);
    if (result.keywords !== value) onChange(result.keywords);
    if (!result.error) setDraft("");
  };

  const remove = (keyword) => {
    setError("");
    onChange(value.filter((k) => k !== keyword));
  };

  const chips = value.length ? (
    <div className="flex flex-wrap items-center gap-2">
      {value.map((keyword) => (
        <span
          key={keyword}
          className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full bg-[#F5F5F5] border border-[#E5E5E5] text-[12px] font-medium text-[#131313]"
        >
          <span>{keyword}</span>
          <button
            type="button"
            disabled={disabled}
            onClick={() => remove(keyword)}
            aria-label={`Remove keyword ${keyword}`}
            className="text-[#777777] hover:text-[#DC2626] cursor-pointer inline-flex"
          >
            <MIcon name="close" size={13} />
          </button>
        </span>
      ))}
    </div>
  ) : null;

  const onKeyDown = (event) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      commit();
    } else if (event.key === "Backspace" && !draft && value.length) {
      remove(value[value.length - 1]);
    }
  };

  const input = (
    <input
      id={id}
      type="text"
      value={draft}
      disabled={disabled || full}
      maxLength={60}
      onChange={(event) => {
        setDraft(event.target.value);
        if (error) setError("");
      }}
      onKeyDown={onKeyDown}
      onBlur={() => draft.trim() && commit()}
      placeholder={full ? `Maximum ${KEYWORDS_MAX} keywords added` : placeholder || "Type a keyword and press Enter..."}
      className={
        variant === "boxed"
          ? "w-full text-[13px] text-[#131313] placeholder:text-[#A3A3A3] bg-transparent outline-none disabled:cursor-not-allowed"
          : `${inputClass(false)} flex-1 h-10 px-3 text-[13px] disabled:bg-[#F7F7F7] disabled:cursor-not-allowed`
      }
    />
  );

  return (
    <div className="flex flex-col gap-2">
      {variant === "boxed" ? (
        <div className="flex flex-col gap-2 p-3 rounded-lg border border-[#E5E5E5] bg-white focus-within:border-[#204654] focus-within:ring-2 focus-within:ring-[#204654]/15">
          {chips}
          {input}
        </div>
      ) : (
        <>
          {chips}
          <div className="flex items-center gap-2">
            {input}
            <button type="button" onClick={commit} disabled={disabled || full || !draft.trim()} className={secondaryButtonClass}>
              Add
            </button>
          </div>
        </>
      )}
      {error ? <span className="text-[12px] text-[#DC2626]">{error}</span> : null}
    </div>
  );
}

export const keywordsRemainingLabel = (count) => `${Math.max(0, KEYWORDS_MAX - count)} of ${KEYWORDS_MAX} remaining`;
