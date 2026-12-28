"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { createNewsSeries } from "@/utils/newsPublisher";

import MIcon from "../ui/MIcon";
import Modal from "../ui/Modal";
import { FieldError, KeywordInput, inputClass, keywordsRemainingLabel, primaryButtonClass, secondaryButtonClass } from "./PostFormParts";
import { SERIES_NAME_MAX } from "./newsPostForm";

/**
 * "Create News Series": category (active ones only), name, up to 6 keywords.
 * `onCreated(series)` gets the new series; the composer selects it.
 */
export default function CreateSeriesModal({ open, onClose, categories, defaultCategoryId, onCreated, onAuthError }) {
  const [categoryId, setCategoryId] = useState("");
  const [name, setName] = useState("");
  const [keywords, setKeywords] = useState([]);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCategoryId(defaultCategoryId && categories.some((c) => c.id === defaultCategoryId) ? defaultCategoryId : categories[0]?.id || "");
    setName("");
    setKeywords([]);
    setErrors({});
    // Reset only when the modal opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const submit = async (event) => {
    event.preventDefault();
    const next = {};
    if (!categoryId) next.categoryId = "Select a category";
    if (!name.trim()) next.name = "Enter a series name";
    setErrors(next);
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      const series = await createNewsSeries({ categoryId, name: name.trim(), keywords });
      onCreated(series);
    } catch (error) {
      if (onAuthError?.(error)) return;
      if (error.status === 409) {
        setErrors({ name: error.apiMessage || "You already have a series with this name." });
      } else if (error.details?.length) {
        const fieldErrors = {};
        error.details.forEach((d) => {
          const field = d.field === "categoryId" || d.field === "keywords" ? d.field : d.field === "name" ? "name" : "form";
          fieldErrors[field] = fieldErrors[field] || d.message;
        });
        setErrors(fieldErrors);
      } else {
        setErrors({ form: error.message });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Create News Series" maxWidth={540} dismissible={!busy}>
      <p className="text-[13px] text-[#666666] leading-relaxed mt-1">
        Create a series to group related news stories under one coverage topic.
      </p>

      <form onSubmit={submit} noValidate className="flex flex-col gap-4 mt-5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="series-category" className="text-[14px] font-medium text-[#333333]">
            Select Category <span className="text-[#EF4444]">*</span>
          </label>
          <div className="relative flex items-center w-full">
            <select
              id="series-category"
              value={categoryId}
              disabled={busy || categories.length === 0}
              onChange={(event) => setCategoryId(event.target.value)}
              aria-invalid={Boolean(errors.categoryId) || undefined}
              className={`${inputClass(Boolean(errors.categoryId))} h-11 px-3.5 pr-10 appearance-none cursor-pointer`}
            >
              {categories.length === 0 ? <option value="">No active categories</option> : null}
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            <MIcon name="expand_more" size={20} className="text-[#777777] absolute right-3 pointer-events-none" />
          </div>
          <div className="flex items-center gap-1.5 mt-0.5 text-[12px] text-[#777777]">
            <MIcon name="info" size={15} className="text-[#888888]" />
            <span>
              Want to create a new category? Go to{" "}
              <Link href="/publisher/categories" className="text-[#204654] font-medium hover:underline">
                Manage Categories
              </Link>{" "}
              first.
            </span>
          </div>
          <FieldError message={errors.categoryId} />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="series-name" className="text-[14px] font-medium text-[#333333]">
            Series Name <span className="text-[#EF4444]">*</span>
          </label>
          <input
            id="series-name"
            type="text"
            data-autofocus
            value={name}
            maxLength={SERIES_NAME_MAX}
            disabled={busy}
            onChange={(event) => {
              setName(event.target.value);
              if (errors.name) setErrors((e) => ({ ...e, name: "" }));
            }}
            placeholder="Enter a series name"
            aria-invalid={Boolean(errors.name) || undefined}
            className={`${inputClass(Boolean(errors.name))} h-11 px-3.5`}
          />
          <FieldError message={errors.name} />
        </div>

        <div className="flex flex-col gap-2 pt-1">
          <div className="flex items-center justify-between">
            <label htmlFor="series-keywords" className="text-[14px] font-medium text-[#333333]">
              Keywords
            </label>
            <span className="text-[12px] text-[#777777]">Optional • {keywordsRemainingLabel(keywords.length)}</span>
          </div>
          <KeywordInput
            id="series-keywords"
            variant="boxed"
            value={keywords}
            onChange={setKeywords}
            disabled={busy}
            placeholder="Add keywords and press Enter..."
          />
          <FieldError message={errors.keywords} />
        </div>

        {errors.form ? (
          <div role="alert" className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-[13px] text-[#B91C1C]">
            {errors.form}
          </div>
        ) : null}

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E5E5E5]">
          <button type="button" onClick={onClose} disabled={busy} className={secondaryButtonClass}>
            Cancel
          </button>
          <button type="submit" disabled={busy || categories.length === 0} className={primaryButtonClass}>
            {busy ? <MIcon name="progress_activity" size={16} className="animate-spin" /> : null}
            {busy ? "Creating…" : "Create Series"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
