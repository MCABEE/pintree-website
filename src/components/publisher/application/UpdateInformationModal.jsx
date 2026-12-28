"use client";

import { useRef, useState } from "react";

import {
  deleteApplicationDocument,
  submitApplicationResponse,
  uploadApplicationDocument,
} from "@/utils/newsPublisher";

import { secondaryButtonClass } from "../posts/PostFormParts";
import MIcon from "../ui/MIcon";
import Modal from "../ui/Modal";
import RequestedItemFields from "./RequestedItemFields";
import { createAnswers, findAnswerProblems, toResponseItems } from "./requestForm";

/**
 * "Update Information": only the details and files the reviewer asked for. Files upload when Submit is
 * pressed, then the answers go in one call. Closing keeps what was typed; retrying after a failure does
 * not upload a file twice.
 * `onSubmitted()` runs after success, `onOutdated(message)` when the request was already answered or
 * decided, `onAuthError(error)` returns true when it handled a 401.
 */
export default function UpdateInformationModal({ open, onClose, application, onSubmitted, onOutdated, onAuthError }) {
  const { items, notes } = application.actionRequired;
  const [answers, setAnswers] = useState(() => createAnswers(items));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [progress, setProgress] = useState(""); // text on the button while working
  const formRef = useRef(null);
  const working = Boolean(progress);

  const updateAnswer = (itemId, change) =>
    setAnswers((current) => ({ ...current, [itemId]: { ...current[itemId], ...change(current[itemId]) } }));

  const clearErrors = (...keys) =>
    setErrors((current) => Object.fromEntries(Object.entries(current).filter(([key]) => !keys.includes(key))));

  const showErrors = (problems) => {
    setErrors(problems);
    requestAnimationFrame(() => {
      const first = formRef.current?.querySelector('[data-error="true"]');
      first?.scrollIntoView({ behavior: "smooth", block: "center" });
      first?.querySelector("input:not([type=file]), select, textarea, button")?.focus({ preventScroll: true });
    });
  };

  const removeFile = (itemId, entry) => {
    updateAnswer(itemId, (answer) => ({ files: answer.files.filter((file) => file.key !== entry.key) }));
    // Uploaded by an attempt that failed later on: don't leave it on the application.
    if (entry.documentId) deleteApplicationDocument(application.applicationId, entry.documentId).catch(() => {});
  };

  /** Uploads what isn't uploaded yet. Resolves the answers with every documentId, or null after showing an error. */
  const uploadFiles = async () => {
    let current = answers;
    const waiting = items.flatMap((item) =>
      answers[item.id].files.filter((entry) => !entry.documentId).map((entry) => ({ item, entry })),
    );
    for (const [index, { item, entry }] of waiting.entries()) {
      setProgress(`Uploading ${index + 1} of ${waiting.length}…`);
      try {
        const { documentId } = await uploadApplicationDocument(application.applicationId, entry.file, item.documentType);
        if (!documentId) throw new Error("Could not upload the document.");
        current = {
          ...current,
          [item.id]: {
            ...current[item.id],
            files: current[item.id].files.map((file) => (file.key === entry.key ? { ...file, documentId } : file)),
          },
        };
        setAnswers(current);
      } catch (error) {
        if (!onAuthError(error)) showErrors({ [`${item.id}.documentIds`]: `${entry.file.name}: ${error.message}` });
        return null;
      }
    }
    return current;
  };

  const submit = async (event) => {
    event.preventDefault();
    if (working) return;
    setFormError("");
    const problems = findAnswerProblems(items, answers);
    if (Object.keys(problems).length) {
      showErrors(problems);
      return;
    }
    setErrors({});
    setProgress("Submitting…");
    try {
      const uploaded = await uploadFiles();
      if (!uploaded) return;
      setProgress("Submitting…");
      await submitApplicationResponse({
        applicationId: application.applicationId,
        items: toResponseItems(items, uploaded),
      });
      onSubmitted();
    } catch (error) {
      if (onAuthError(error)) return;
      if (error.status === 409) {
        onOutdated(error.apiMessage);
        return;
      }
      const fieldErrors = Object.fromEntries((error.details || []).filter((d) => d.field).map((d) => [d.field, d.message]));
      if (error.status === 422 && Object.keys(fieldErrors).length) showErrors(fieldErrors);
      setFormError(error.status === 422 ? error.apiMessage : error.message);
    } finally {
      setProgress("");
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Update Information" maxWidth={640} dismissible={!working}>
      <p className="text-[13px] text-[#666666] leading-relaxed mt-1">
        Provide the details our verification team requested. Your application goes back for review when you submit.
      </p>

      <form ref={formRef} onSubmit={submit} noValidate className="flex flex-col gap-4 mt-5">
        {notes ? (
          <div className="rounded-xl bg-[#FFFBEB] border border-[#FDE68A] p-4 flex flex-col gap-1">
            <span className="text-[12px] font-semibold text-[#B45309]">Note from Pintree</span>
            <p className="text-[13px] text-[#4C4546] leading-relaxed whitespace-pre-line break-words">{notes}</p>
          </div>
        ) : null}

        {items.map((item, index) => (
          <RequestedItemFields
            key={item.id}
            number={index + 1}
            item={item}
            answer={answers[item.id]}
            errors={errors}
            disabled={working}
            onValue={(name, value) => {
              updateAnswer(item.id, (answer) => ({ values: { ...answer.values, [name]: value } }));
              clearErrors(`${item.id}.values.${name}`);
            }}
            onNote={(note) => {
              updateAnswer(item.id, () => ({ note }));
              clearErrors(`${item.id}.note`);
            }}
            onAddFiles={(files) => {
              updateAnswer(item.id, (answer) => ({ files: [...answer.files, ...files] }));
              clearErrors(`${item.id}.documentIds`, `${item.id}.note`);
            }}
            onRemoveFile={(entry) => {
              removeFile(item.id, entry);
              clearErrors(`${item.id}.documentIds`);
            }}
          />
        ))}

        {formError ? (
          <div role="alert" className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-[13px] text-[#B91C1C]">
            {formError}
          </div>
        ) : null}

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E5E5E5]">
          <button type="button" onClick={onClose} disabled={working} className={secondaryButtonClass}>
            Cancel
          </button>
          <button
            type="submit"
            disabled={working}
            className="h-10 px-5 rounded-lg bg-black hover:bg-[#1b1b1b] text-[13px] font-semibold text-white transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-60 disabled:cursor-wait"
          >
            {working ? <MIcon name="progress_activity" size={16} className="animate-spin" /> : null}
            <span aria-live="polite">{progress || "Submit"}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
