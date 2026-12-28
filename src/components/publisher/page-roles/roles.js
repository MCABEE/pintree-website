import { OWNER_ROLES } from "../application/requestForm";

/** What a member may do here ("Access"). Their role in the organisation is separate and gives no permissions. */
export const ROLE_INFO = {
  OWNER: "Everything, including managing members and transferring ownership. There is always one owner.",
  ADMIN: "Create and publish posts, and manage every member except the owner.",
  EDITOR: "Create, publish and schedule posts and series. Cannot manage members.",
};

/** Roles that can be given to someone; ownership is transferred instead. */
export const ASSIGNABLE_ROLES = ["ADMIN", "EDITOR"];

export const TITLE_MAX = 150;

const OTHER = "OTHER";

/** A saved title as the onboarding choice it came from; any other text is "Other" with that text. */
export function toOrgRole(title) {
  if (!title) return { value: "", other: "" };
  const known = OWNER_ROLES.find((option) => option.value !== OTHER && option.label === title);
  return known ? { value: known.value, other: "" } : { value: OTHER, other: title };
}

/** The title to save: the choice's label, or the typed text for "Other". */
export function titleOf({ value, other }) {
  if (value === OTHER) return other.trim() || null;
  return OWNER_ROLES.find((option) => option.value === value)?.label ?? null;
}

export function orgRoleErrors({ value, other }) {
  if (!value) return { title: "Select their role in the organisation" };
  if (value === OTHER && !other.trim()) return { otherTitle: "Specify the role" };
  return {};
}

/** Puts a server error under the field it belongs to; anything else goes in `form`. */
export function fieldErrorsOf(error, fields) {
  const errors = {};
  if (error.status === 400) {
    (error.details || []).forEach(({ field, message }) => {
      const key = fields.includes(field) ? field : "form";
      errors[key] = errors[key] || message;
    });
  } else {
    // These carry a code in details, and a readable message for the field it names.
    const field = error.details?.[0]?.field;
    errors[fields.includes(field) ? field : "form"] = error.apiMessage || error.message;
  }
  return Object.keys(errors).length ? errors : { form: error.message };
}
