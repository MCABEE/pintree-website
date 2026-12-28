"use client";

import { FieldError, FieldLabel, inputClass } from "../posts/PostFormParts";
import DocumentPicker from "./DocumentPicker";
import { FIELDS, NOTE_MAX, takesNote, visibleFields } from "./requestForm";

/** One requested item in the popup: its details, a note, and its files. `errors` uses the server's field keys. */
export default function RequestedItemFields({ number, item, answer, onValue, onNote, onAddFiles, onRemoveFile, errors, disabled }) {
  const fields = visibleFields(item, answer);
  const noteKey = `${item.id}.note`;
  const documentsKey = `${item.id}.documentIds`;

  const renderField = (name) => {
    const field = FIELDS[name];
    const key = `${item.id}.values.${name}`;
    const error = errors[key];
    const shared = {
      id: key,
      value: answer.values[name],
      disabled,
      onChange: (event) => onValue(name, event.target.value),
      "aria-invalid": Boolean(error) || undefined,
      "aria-describedby": error ? `${key}-error` : undefined,
      className: `${inputClass(Boolean(error))} h-10 px-3`,
    };
    return (
      <div key={name} data-error={error ? "true" : undefined} className="flex flex-col gap-1.5">
        <FieldLabel htmlFor={key} required={field.required}>
          {field.label}
        </FieldLabel>
        {field.options ? (
          <select {...shared}>
            <option value="">Select…</option>
            {field.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        ) : (
          <input
            {...shared}
            type={field.type || "text"}
            maxLength={field.maxLength}
            placeholder={field.placeholder}
            max={field.type === "date" ? new Date().toISOString().slice(0, 10) : undefined}
          />
        )}
        <FieldError id={`${key}-error`} message={error} />
      </div>
    );
  };

  return (
    <fieldset className="rounded-xl border border-[#E5E5E5] p-4 min-w-0">
      <legend className="sr-only">{item.title}</legend>
      <div aria-hidden="true" className="flex items-start gap-2.5 mb-4">
        <span className="w-6 h-6 rounded-full bg-[#131313] text-white text-[12px] font-semibold flex items-center justify-center shrink-0">
          {number}
        </span>
        <span className="text-[15px] font-semibold text-[#131313] leading-6 break-words min-w-0">{item.title}</span>
      </div>

      <div className="flex flex-col gap-4">
        {fields.length ? <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{fields.map(renderField)}</div> : null}

        {takesNote(item) ? (
          <div data-error={errors[noteKey] ? "true" : undefined} className="flex flex-col gap-1.5">
            <FieldLabel htmlFor={noteKey} hint="(Optional if you upload a document)">
              Note
            </FieldLabel>
            <textarea
              id={noteKey}
              rows={3}
              value={answer.note}
              maxLength={NOTE_MAX}
              disabled={disabled}
              onChange={(event) => onNote(event.target.value)}
              placeholder="Add anything our team should know..."
              aria-invalid={Boolean(errors[noteKey]) || undefined}
              aria-describedby={errors[noteKey] ? `${noteKey}-error` : undefined}
              className={`${inputClass(Boolean(errors[noteKey]))} p-3 resize-y`}
            />
            <FieldError id={`${noteKey}-error`} message={errors[noteKey]} />
          </div>
        ) : null}

        {item.documentType ? (
          <DocumentPicker
            id={documentsKey}
            title={item.title}
            files={answer.files}
            onAdd={onAddFiles}
            onRemove={onRemoveFile}
            required={item.documentRequired}
            error={errors[documentsKey]}
            disabled={disabled}
          />
        ) : null}
        <FieldError message={errors[item.id]} />
      </div>
    </fieldset>
  );
}
