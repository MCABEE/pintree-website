"use client";

import { useEffect, useRef, useState } from "react";

import { NEWS_IMAGE_MAX_BYTES, NEWS_IMAGE_TYPES, uploadNewsImage } from "@/utils/newsPublisher";

import MIcon from "../ui/MIcon";
import { htmlHasContent } from "./newsPostForm";

const escapeAttr = (value) =>
  String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const TOOLBAR = [
  { cmd: "formatBlock", value: "H2", label: "H2", title: "Heading" },
  { cmd: "formatBlock", value: "P", label: "P", title: "Paragraph" },
  "divider",
  { cmd: "bold", icon: "format_bold", title: "Bold" },
  { cmd: "italic", icon: "format_italic", title: "Italic" },
  "divider",
  { cmd: "insertUnorderedList", icon: "format_list_bulleted", title: "Bullet list" },
  { cmd: "insertOrderedList", icon: "format_list_numbered", title: "Numbered list" },
  { cmd: "formatBlock", value: "BLOCKQUOTE", icon: "format_quote", title: "Quote" },
  "divider",
];

/**
 * The "Detailed Article" editor. Uncontrolled: `initialHtml` is read once on mount (remount with a
 * new `key` to load another draft) and every change goes out through `onChange(html)`. The server
 * sanitises the HTML (headings, paragraphs, bold, italic, lists, quotes, links, its own images).
 */
export default function RichTextEditor({ id, initialHtml = "", onChange, onError, hasError, describedBy, disabled }) {
  const editorRef = useRef(null);
  const savedRange = useRef(null);
  const fileRef = useRef(null);
  const [empty, setEmpty] = useState(!htmlHasContent(initialHtml));
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("https://");
  const [linkError, setLinkError] = useState("");
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (editorRef.current) editorRef.current.innerHTML = initialHtml || "";
    // Read once: later changes come from the user typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const emit = () => {
    const html = editorRef.current?.innerHTML || "";
    setEmpty(!htmlHasContent(html));
    onChange?.(html);
  };

  const saveSelection = () => {
    const selection = window.getSelection();
    if (selection?.rangeCount && editorRef.current?.contains(selection.anchorNode)) {
      savedRange.current = selection.getRangeAt(0).cloneRange();
    }
  };

  const restoreSelection = () => {
    const editor = editorRef.current;
    editor?.focus();
    const selection = window.getSelection();
    if (!selection) return;
    selection.removeAllRanges();
    if (savedRange.current) {
      selection.addRange(savedRange.current);
    } else if (editor) {
      const range = document.createRange();
      range.selectNodeContents(editor);
      range.collapse(false);
      selection.addRange(range);
    }
  };

  // document.execCommand is deprecated but still the only built-in way to edit rich text; every
  // browser supports these commands.
  const run = (cmd, value) => {
    restoreSelection();
    document.execCommand(cmd, false, value);
    saveSelection();
    emit();
  };

  const applyLink = () => {
    const url = linkUrl.trim();
    let valid = false;
    try {
      valid = ["http:", "https:"].includes(new URL(url).protocol);
    } catch {
      valid = false;
    }
    if (!valid) {
      setLinkError("Enter a link that starts with http:// or https://");
      return;
    }
    restoreSelection();
    const selection = window.getSelection();
    if (selection && selection.isCollapsed) {
      document.execCommand("insertHTML", false, `<a href="${escapeAttr(url)}">${escapeAttr(url)}</a>`);
    } else {
      document.execCommand("createLink", false, url);
    }
    setLinkOpen(false);
    setLinkError("");
    emit();
  };

  const insertImage = async (file) => {
    if (!file) return;
    if (!NEWS_IMAGE_TYPES.includes(file.type)) {
      onError?.("Use a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > NEWS_IMAGE_MAX_BYTES) {
      onError?.("The image is larger than 5MB.");
      return;
    }
    setUploading(true);
    try {
      const image = await uploadNewsImage(file, "BODY");
      restoreSelection();
      document.execCommand("insertHTML", false, `<img src="${escapeAttr(image.url)}" alt=""><p><br></p>`);
      emit();
    } catch (error) {
      onError?.(error.message, error);
    } finally {
      setUploading(false);
    }
  };

  const buttonClass =
    "rounded hover:bg-[#E5E5E5] text-[#525252] hover:text-[#131313] flex items-center justify-center cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed";

  return (
    <div
      className={`rounded-lg border overflow-hidden bg-white transition-colors ${
        hasError ? "border-[#DC2626]" : "border-[#E5E5E5] focus-within:border-[#204654]"
      }`}
    >
      <div role="toolbar" aria-label="Formatting" className="flex flex-wrap items-center gap-1 px-2.5 py-2 bg-[#F7F7F7] border-b border-[#E5E5E5]">
        {TOOLBAR.map((item, index) =>
          item === "divider" ? (
            <span key={`d${index}`} className="w-px h-4 bg-[#E5E5E5] mx-1" />
          ) : (
            <button
              key={item.title}
              type="button"
              title={item.title}
              aria-label={item.title}
              disabled={disabled}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => run(item.cmd, item.value)}
              className={`${buttonClass} ${item.icon ? "w-7 h-7" : "px-2 py-1 text-[12px] font-semibold"}`}
            >
              {item.icon ? <MIcon name={item.icon} size={17} /> : item.label}
            </button>
          ),
        )}
        <button
          type="button"
          title="Hyperlink"
          aria-label="Insert link"
          aria-expanded={linkOpen}
          disabled={disabled}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            saveSelection();
            setLinkUrl("https://");
            setLinkError("");
            setLinkOpen((open) => !open);
          }}
          className={`${buttonClass} w-7 h-7`}
        >
          <MIcon name="link" size={17} />
        </button>
        <button
          type="button"
          title="Insert image"
          aria-label="Insert image"
          disabled={disabled || uploading}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            saveSelection();
            fileRef.current?.click();
          }}
          className={`${buttonClass} w-7 h-7`}
        >
          <MIcon name={uploading ? "progress_activity" : "image"} size={17} className={uploading ? "animate-spin" : ""} />
        </button>
        <input
          ref={fileRef}
          type="file"
          accept={NEWS_IMAGE_TYPES.join(",")}
          className="hidden"
          onChange={(event) => {
            insertImage(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </div>

      {linkOpen ? (
        <div className="flex flex-col gap-1 px-2.5 py-2 border-b border-[#E5E5E5] bg-white">
          <div className="flex items-center gap-2">
            <input
              type="url"
              autoFocus
              value={linkUrl}
              onChange={(event) => setLinkUrl(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  applyLink();
                } else if (event.key === "Escape") {
                  setLinkOpen(false);
                }
              }}
              aria-label="Link address"
              className="flex-1 h-8 px-2.5 rounded-md border border-[#E5E5E5] text-[13px] outline-none focus:border-[#204654]"
            />
            <button type="button" onClick={applyLink} className="h-8 px-3 rounded-md bg-[#204654] text-white text-[12px] font-semibold cursor-pointer">
              Add link
            </button>
            <button type="button" onClick={() => setLinkOpen(false)} className="h-8 px-2 rounded-md text-[12px] text-[#525252] hover:bg-[#F5F5F5] cursor-pointer">
              Cancel
            </button>
          </div>
          {linkError ? <span className="text-[12px] text-[#DC2626]">{linkError}</span> : null}
        </div>
      ) : null}

      <div className="relative">
        {empty ? (
          <span aria-hidden="true" className="pointer-events-none absolute left-4 top-4 text-[14px] text-[#A3A3A3]">
            Write the full story here. Add context, quotes, and verified reporting...
          </span>
        ) : null}
        <div
          id={id}
          ref={editorRef}
          role="textbox"
          aria-multiline="true"
          aria-label="Detailed article"
          aria-invalid={hasError || undefined}
          aria-describedby={describedBy}
          contentEditable={!disabled}
          suppressContentEditableWarning
          onInput={emit}
          onBlur={saveSelection}
          onKeyUp={saveSelection}
          onMouseUp={saveSelection}
          onPaste={(event) => {
            // Paste as plain text: copied pages bring styles and markup the article can't keep.
            event.preventDefault();
            const text = event.clipboardData.getData("text/plain");
            document.execCommand("insertText", false, text);
            emit();
          }}
          className="[&_h2]:text-[18px] [&_h2]:font-semibold [&_h2]:my-2 [&_h3]:text-[16px] [&_h3]:font-semibold [&_p]:my-1.5 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_blockquote]:border-l-4 [&_blockquote]:border-[#204654]/30 [&_blockquote]:pl-3 [&_blockquote]:text-[#525252] [&_blockquote]:italic [&_a]:text-[#204654] [&_a]:underline [&_img]:max-w-full [&_img]:rounded-lg [&_img]:my-2 min-h-[220px] max-h-[560px] overflow-y-auto p-4 text-[14px] text-[#131313] leading-relaxed outline-none"
        />
      </div>
    </div>
  );
}
