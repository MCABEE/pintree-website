"use client";

import { useRef, useState } from "react";

import { FieldError } from "../posts/PostFormParts";
import MIcon from "../ui/MIcon";
import { DOCUMENT_TYPES, FILES_MAX, fileProblem, formatFileSize } from "./requestForm";

let nextKey = 1;

/** Files for one requested item. They stay in the browser until the popup is submitted. */
export default function DocumentPicker({ id, title, files, onAdd, onRemove, required, error, disabled }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [pickError, setPickError] = useState("");
  const full = files.length >= FILES_MAX;
  const shownError = pickError || error;

  const add = (list) => {
    const picked = Array.from(list || []);
    if (!picked.length) return;
    const room = FILES_MAX - files.length;
    const good = picked.filter((file) => !fileProblem(file));
    const firstBad = picked.find((file) => fileProblem(file));
    setPickError(
      firstBad
        ? `${firstBad.name}: ${fileProblem(firstBad)}`
        : good.length > room
          ? `You can attach up to ${FILES_MAX} files.`
          : "",
    );
    const accepted = good.slice(0, room).map((file) => ({ key: nextKey++, file, documentId: null }));
    if (accepted.length) onAdd(accepted);
  };

  return (
    <div className="flex flex-col gap-1.5" data-error={shownError ? "true" : undefined}>
      <span id={`${id}-label`} className="text-[13px] font-medium text-[#131313]">
        {required ? "Document" : "Supporting document"}
        {required ? <span className="text-[#EF4444]"> *</span> : <span className="text-[12px] text-[#777777] font-normal"> (Optional)</span>}
      </span>

      {files.map((entry) => (
        <div key={entry.key} className="flex items-center gap-3 rounded-lg border border-[#E5E5E5] bg-white px-3 py-2">
          <MIcon name="description" size={20} className="text-[#525252] shrink-0" />
          <span className="flex-1 min-w-0 flex flex-col">
            <span className="text-[13px] font-medium text-[#131313] truncate">{entry.file.name}</span>
            <span className="text-[11px] text-[#777777]">
              {formatFileSize(entry.file.size)}
              {entry.documentId ? " · Uploaded" : ""}
            </span>
          </span>
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              setPickError("");
              onRemove(entry);
            }}
            aria-label={`Remove ${entry.file.name}`}
            className="p-1 rounded text-[#777777] hover:text-[#DC2626] cursor-pointer inline-flex disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <MIcon name="close" size={16} />
          </button>
        </div>
      ))}

      {!full ? (
        <div
          onDragOver={(event) => {
            event.preventDefault();
            if (!disabled) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            if (!disabled) add(event.dataTransfer.files);
          }}
          className={`rounded-lg border border-dashed px-4 py-3 flex flex-wrap items-center gap-3 transition-colors ${
            dragging ? "border-[#131313] bg-[#F5F5F5]" : shownError ? "border-[#DC2626] bg-[#FEF2F2]" : "border-[#D4D4D4] bg-[#FAFAFA]"
          }`}
        >
          <MIcon name="cloud_upload" size={22} className="text-[#525252]" />
          <span className="flex-1 min-w-[150px] flex flex-col">
            <span className="text-[13px] font-medium text-[#131313]">Drop a file here</span>
            <span className="text-[11px] text-[#777777]">PDF, JPG or PNG up to 15 MB</span>
          </span>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={disabled}
            aria-label={`Browse files for ${title}`}
            aria-describedby={shownError ? `${id}-error` : undefined}
            className="h-8 px-3 rounded-lg border border-[#E5E5E5] bg-white hover:bg-[#F5F5F5] text-[12px] font-medium text-[#131313] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Browse
          </button>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={DOCUMENT_TYPES.join(",")}
            className="hidden"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(event) => {
              add(event.target.files);
              event.target.value = "";
            }}
          />
        </div>
      ) : null}
      <FieldError id={`${id}-error`} message={shownError} />
    </div>
  );
}
