"use client";

import { useRef, useState } from "react";

import { NEWS_IMAGE_MAX_BYTES, NEWS_IMAGE_TYPES, uploadNewsImage } from "@/utils/newsPublisher";

import MIcon from "../ui/MIcon";
import { FieldError } from "./PostFormParts";

/**
 * Drag-and-drop or Browse Files upload for the featured image (POST /news-media/media/images,
 * purpose FEATURED). `value` is `{ id, url }`; `onChange(null)` removes it.
 */
export default function FeaturedImageField({ value, onChange, onUploadError, error, disabled }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [localError, setLocalError] = useState("");

  const upload = async (file) => {
    if (!file) return;
    setLocalError("");
    if (!NEWS_IMAGE_TYPES.includes(file.type)) {
      setLocalError("Use a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > NEWS_IMAGE_MAX_BYTES) {
      setLocalError("The image is larger than 5MB.");
      return;
    }
    setUploading(true);
    try {
      const image = await uploadNewsImage(file, "FEATURED");
      onChange({ id: image.id, url: image.url });
    } catch (uploadError) {
      if (!onUploadError?.(uploadError)) setLocalError(uploadError.message);
    } finally {
      setUploading(false);
    }
  };

  const pick = () => inputRef.current?.click();
  const shownError = localError || error;

  const fileInput = (
    <input
      ref={inputRef}
      id="featuredImageId"
      type="file"
      accept={NEWS_IMAGE_TYPES.join(",")}
      className="hidden"
      onChange={(event) => {
        upload(event.target.files?.[0]);
        event.target.value = "";
      }}
    />
  );

  if (value?.url) {
    return (
      <div className="flex flex-col gap-2">
        <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-[#E5E5E5] bg-[#F5F5F5]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value.url} alt="" className="w-full h-full object-cover" />
          {uploading ? (
            <div className="absolute inset-0 bg-white/70 flex items-center justify-center text-[13px] font-medium text-[#204654] gap-2">
              <MIcon name="progress_activity" className="animate-spin" /> Uploading…
            </div>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={pick}
            disabled={disabled || uploading}
            className="h-9 px-3.5 rounded-lg border border-[#E5E5E5] bg-white hover:bg-[#F7F7F7] text-[13px] font-medium text-[#131313] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <MIcon name="swap_horiz" size={17} /> Replace
          </button>
          <button
            type="button"
            onClick={() => onChange(null)}
            disabled={disabled || uploading}
            className="h-9 px-3.5 rounded-lg border border-[#E5E5E5] bg-white hover:bg-[#FEF2F2] hover:text-[#DC2626] text-[13px] font-medium text-[#525252] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <MIcon name="delete" size={17} /> Remove
          </button>
        </div>
        {fileInput}
        <FieldError id="featuredImageId-error" message={shownError} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (!disabled && !uploading) upload(event.dataTransfer.files?.[0]);
        }}
        className={`rounded-xl border border-dashed p-6 flex flex-col items-center justify-center text-center gap-2 transition-colors ${
          dragging ? "border-[#204654] bg-[#204654]/[0.04]" : shownError ? "border-[#DC2626] bg-[#FEF2F2]" : "border-[#D4D4D4] bg-[#F7F7F7]"
        }`}
      >
        <div className="w-10 h-10 rounded-lg bg-white border border-[#E5E5E5] flex items-center justify-center text-[#525252]">
          <MIcon name={uploading ? "progress_activity" : "cloud_upload"} size={22} className={uploading ? "animate-spin" : ""} />
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-[13px] font-medium text-[#131313]">
            {uploading ? "Uploading your image…" : "Drag and drop your featured image here"}
          </span>
          <span className="text-[12px] text-[#777777]">Recommended 16:9 ratio · JPG, PNG or WebP up to 5MB</span>
        </div>
        <button
          type="button"
          onClick={pick}
          disabled={disabled || uploading}
          className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#E5E5E5] bg-white hover:bg-[#F5F5F5] text-[12px] font-medium text-[#131313] cursor-pointer disabled:opacity-50"
        >
          Browse Files
        </button>
        {fileInput}
      </div>
      <FieldError id="featuredImageId-error" message={shownError} />
    </div>
  );
}
