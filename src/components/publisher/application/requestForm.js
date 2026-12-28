/**
 * "Update Information" popup: what each requested detail looks like, the checks the server also runs,
 * and the body for POST /news-media/application/response.
 */

export const NOTE_MAX = 1000;
export const FILES_MAX = 3;
export const DOCUMENT_MAX_BYTES = 15 * 1024 * 1024;
export const DOCUMENT_TYPES = ["application/pdf", "image/jpeg", "image/png"];

export const OWNER_ROLES = [
  { value: "FOUNDER", label: "Founder / Co-Founder" },
  { value: "CHAIRMAN_MANAGING_DIRECTOR", label: "Chairman / Managing Director" },
  { value: "OWNER_PROPRIETOR_PARTNER", label: "Owner / Proprietor / Partner" },
  { value: "EDITORIAL_STAFF", label: "Editorial Staff / Editor-in-Chief" },
  { value: "MANAGEMENT_OPERATIONS", label: "Management / Operations / Director" },
  { value: "AUTHORISED_REPRESENTATIVE", label: "Authorised Representative" },
  { value: "OTHER", label: "Other" },
];

/** The server decides which of these an item asks for (the keys of `item.values`). */
export const FIELDS = {
  legalRegistrationNumber: { label: "Registration number", required: true, maxLength: 100 },
  registrationAuthority: { label: "Registration authority", required: true, maxLength: 255 },
  dateOfRegistration: { label: "Date of registration", type: "date" },
  regulatoryReferenceId: { label: "Regulatory reference ID", maxLength: 100 },
  officialWebsite: { label: "Official website", required: true, type: "url", maxLength: 500, placeholder: "https://www.example.com" },
  registeredOrgName: { label: "Registered organisation name", required: true, maxLength: 255 },
  yearEstablished: { label: "Year established", maxLength: 20 },
  ownerRole: { label: "Your role in the organisation", required: true, options: OWNER_ROLES },
  otherRoleSpecification: { label: "Specify your role", required: true, maxLength: 150 },
};

/** Details to show for an item now: "Specify your role" appears only when the role is Other. */
export const visibleFields = (item, answer) =>
  Object.keys(item.values || {}).filter(
    (name) => FIELDS[name] && (name !== "otherRoleSpecification" || answer.values.ownerRole === "OTHER"),
  );

/** Items without details of their own can be explained in a note. */
export const takesNote = (item) => Object.keys(item.values || {}).length === 0;

/** `{ [itemId]: { values, note, files } }`, filled in with what the application has now. */
export function createAnswers(items) {
  return Object.fromEntries(
    items.map((item) => [
      item.id,
      {
        values: Object.fromEntries(Object.entries(item.values || {}).map(([name, value]) => [name, value || ""])),
        note: "",
        /** `{ key, file, documentId }`; documentId is set once uploaded. */
        files: [],
      },
    ]),
  );
}

/** Why a file can't be attached, or "". */
export function fileProblem(file) {
  if (!DOCUMENT_TYPES.includes(file.type)) return "Use a PDF, JPG or PNG file.";
  if (file.size > DOCUMENT_MAX_BYTES) return "The file is larger than 15 MB.";
  if (file.size === 0) return "The file is empty.";
  return "";
}

const isWebUrl = (value) => {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

/** `{ "<itemId>.values.<field>" | "<itemId>.documentIds" | "<itemId>.note": message }`, the server's own keys. */
export function findAnswerProblems(items, answers) {
  const problems = {};
  items.forEach((item) => {
    const answer = answers[item.id];
    visibleFields(item, answer).forEach((name) => {
      const value = answer.values[name].trim();
      const key = `${item.id}.values.${name}`;
      if (!value) {
        if (FIELDS[name].required) problems[key] = "This field is required";
      } else if (FIELDS[name].type === "url" && !isWebUrl(value)) {
        problems[key] = "Enter a link that starts with http:// or https://";
      }
    });
    if (item.documentRequired && answer.files.length === 0) {
      problems[`${item.id}.documentIds`] = "Upload the requested document";
    } else if (!item.documentRequired && takesNote(item) && !answer.note.trim() && answer.files.length === 0) {
      problems[`${item.id}.note`] = "Add a note or upload a document";
    }
  });
  return problems;
}

/** Every file must be uploaded first. */
export function toResponseItems(items, answers) {
  return items.map((item) => {
    const answer = answers[item.id];
    return {
      id: item.id,
      values: Object.fromEntries(visibleFields(item, answer).map((name) => [name, answer.values[name].trim() || null])),
      note: answer.note.trim() || null,
      documentIds: answer.files.map((entry) => entry.documentId),
    };
  });
}

/** "20 December 2026" on the publication's calendar. */
export function formatLongDate(value, timeZone) {
  if (!value) return "—";
  const options = { day: "numeric", month: "long", year: "numeric" };
  try {
    return new Date(value).toLocaleDateString("en-GB", { ...options, timeZone });
  } catch {
    return new Date(value).toLocaleDateString("en-GB", options);
  }
}

export function formatFileSize(bytes) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
