"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { fetchNewsPost, formatCompactNumber } from "@/utils/newsPublisher";

import { formatWhen } from "../activity-log/activityText";
import FeedPreview from "../posts/FeedPreview";
import { articleTextClass, secondaryButtonClass } from "../posts/PostFormParts";
import { newsPostDetailToForm } from "../posts/newsPostForm";
import MIcon from "../ui/MIcon";
import Modal from "../ui/Modal";

/** Mounted while open: a published post, read only. `post` is its row in the list. */
export default function PostDetailsModal({ post, me, onClose, onError }) {
  const [state, setState] = useState({ status: "loading", detail: null, error: "" });
  const latest = useRef(0);

  const load = useCallback(async () => {
    const id = ++latest.current;
    setState({ status: "loading", detail: null, error: "" });
    try {
      const detail = await fetchNewsPost(post.id);
      if (id === latest.current) setState({ status: "ready", detail, error: "" });
    } catch (error) {
      if (id !== latest.current || onError(error)) return;
      setState({ status: "error", detail: null, error: error.message });
    }
  }, [post.id, onError]);

  useEffect(() => {
    load();
    return () => {
      latest.current += 1; // closed: ignore a late answer
    };
  }, [load]);

  const { detail } = state;
  return (
    <Modal open onClose={onClose} title="News post" maxWidth={620}>
      {state.status === "loading" ? (
        <div aria-busy="true" aria-label="Loading the post" className="mt-4 h-[360px] rounded-xl bg-[#F5F5F5] animate-pulse" />
      ) : null}
      {state.status === "error" ? (
        <div className="py-10 text-center">
          <p role="alert" className="text-[14px] text-[#BA1A1A]">
            {state.error}
          </p>
          <button type="button" onClick={load} className={`${secondaryButtonClass} mt-4`}>
            Try again
          </button>
        </div>
      ) : null}
      {detail ? (
        <div className="flex flex-col gap-4 mt-3">
          <p className="text-[13px] text-[#525252]">
            Published {formatWhen(detail.publishedAt, me?.timeZone)}
            {detail.publishedBy ? ` by ${detail.publishedBy.name}` : ""}
          </p>
          {post.removed ? (
            <p className="flex items-start gap-2 text-[13px] text-[#B45309] bg-[#FFF8E6] border border-[#FDE68A] rounded-lg px-3 py-2">
              <MIcon name="visibility_off" />
              This post is no longer in the Pintree feed. Readers can’t see it.
            </p>
          ) : null}
          <FeedPreview
            me={me}
            form={newsPostDetailToForm(detail)}
            categoryName={detail.category?.name || ""}
            specializedName={detail.specializedCategory?.name || ""}
            published={{
              when: formatWhen(detail.publishedAt, me?.timeZone),
              views: post.views === null ? "" : `${formatCompactNumber(post.views)} ${post.views === 1 ? "view" : "views"}`,
            }}
          />
          {detail.format === "ARTICLE" && detail.readMode === "PINTREE" && detail.bodyHtml ? (
            <section aria-labelledby="full-story-title" className="flex flex-col gap-2">
              <h4 id="full-story-title" className="text-[14px] font-semibold text-[#131313]">
                Full story
              </h4>
              {/* The server cleans this HTML every time a post is saved. */}
              <div
                className={`${articleTextClass} rounded-xl border border-[#E5E5E5] p-4 break-words`}
                dangerouslySetInnerHTML={{ __html: detail.bodyHtml }}
              />
            </section>
          ) : null}
          {detail.format === "ARTICLE" && detail.readMode === "EXTERNAL" && detail.externalUrl ? (
            <a
              href={detail.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[13px] font-medium text-[#204654] underline break-all"
            >
              {detail.externalUrl}
            </a>
          ) : null}
          {detail.format === "YOUTUBE" && detail.youtubeUrl ? (
            <a
              href={detail.youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[13px] font-medium text-[#204654] underline break-all"
            >
              Watch on YouTube
            </a>
          ) : null}
        </div>
      ) : null}
    </Modal>
  );
}
