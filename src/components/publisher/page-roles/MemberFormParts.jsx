"use client";

import { MEMBER_ROLE_LABELS } from "@/utils/newsPublisher";

import { OWNER_ROLES } from "../application/requestForm";
import { FieldError, inputClass, primaryButtonClass, secondaryButtonClass } from "../posts/PostFormParts";
import MIcon from "../ui/MIcon";
import { ASSIGNABLE_ROLES, ROLE_INFO, TITLE_MAX } from "./roles";

export function RoleChoice({ value, onChange, disabled, error }) {
  return (
    <fieldset disabled={disabled} className="flex flex-col gap-2">
      <legend className="text-[14px] font-medium text-[#333333] mb-1.5">Access</legend>
      {ASSIGNABLE_ROLES.map((role) => (
        <label
          key={role}
          className={`flex items-start gap-3 rounded-lg border p-3 cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-[#204654]/30 ${
            value === role ? "border-[#204654] bg-[#204654]/5" : "border-[#E5E5E5] hover:bg-[#FBF9F8]"
          }`}
        >
          <input
            type="radio"
            name="member-role"
            value={role}
            checked={value === role}
            onChange={() => onChange(role)}
            className="mt-0.5 accent-[#204654]"
          />
          <span>
            <span className="block text-[13px] font-semibold text-[#131313]">{MEMBER_ROLE_LABELS[role]}</span>
            <span className="block text-[12px] text-[#666666] leading-relaxed">{ROLE_INFO[role]}</span>
          </span>
        </label>
      ))}
      <FieldError message={error} />
    </fieldset>
  );
}

/** The onboarding "Role in the Organisation" list, with a text box for "Other". `value`: { value, other } */
export function OrgRoleField({ value, onChange, disabled, errors, autoFocus = false }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="member-org-role" className="text-[14px] font-medium text-[#333333]">
          Role in the organisation <span className="text-[#EF4444]">*</span>
        </label>
        <div className="relative flex items-center">
          <select
            id="member-org-role"
            value={value.value}
            disabled={disabled}
            data-autofocus={autoFocus || undefined}
            onChange={(event) => onChange({ ...value, value: event.target.value })}
            aria-required="true"
            aria-invalid={Boolean(errors.title) || undefined}
            aria-describedby={errors.title ? "member-org-role-error" : undefined}
            className={`${inputClass(Boolean(errors.title))} h-11 px-3.5 pr-10 appearance-none cursor-pointer`}
          >
            <option value="" disabled>
              Select a role
            </option>
            {OWNER_ROLES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <MIcon name="expand_more" size={20} className="text-[#777777] absolute right-3 pointer-events-none" />
        </div>
        <FieldError id="member-org-role-error" message={errors.title} />
      </div>
      {value.value === "OTHER" ? (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="member-other-role" className="text-[14px] font-medium text-[#333333]">
            Specify the role <span className="text-[#EF4444]">*</span>
          </label>
          <input
            id="member-other-role"
            type="text"
            value={value.other}
            maxLength={TITLE_MAX}
            disabled={disabled}
            onChange={(event) => onChange({ ...value, other: event.target.value })}
            placeholder="Enter their designation or role"
            aria-required="true"
            aria-invalid={Boolean(errors.otherTitle) || undefined}
            aria-describedby={errors.otherTitle ? "member-other-role-error" : undefined}
            className={`${inputClass(Boolean(errors.otherTitle))} h-11 px-3.5`}
          />
          <FieldError id="member-other-role-error" message={errors.otherTitle} />
        </div>
      ) : null}
    </div>
  );
}

export function FormMessage({ children }) {
  if (!children) return null;
  return (
    <p role="alert" className="text-[13px] text-[#BA1A1A] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2">
      {children}
    </p>
  );
}

export function FormButtons({ onCancel, busy, disabled = false, label, busyLabel, danger = false, autoFocus = false }) {
  return (
    <div className="flex items-center justify-end gap-3 pt-1">
      <button type="button" onClick={onCancel} disabled={busy} className={secondaryButtonClass}>
        Cancel
      </button>
      <button
        type="submit"
        disabled={busy || disabled}
        data-autofocus={autoFocus || undefined}
        className={
          danger
            ? "h-10 px-5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-[13px] font-semibold text-white transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait"
            : primaryButtonClass
        }
      >
        {busy ? busyLabel : label}
      </button>
    </div>
  );
}
