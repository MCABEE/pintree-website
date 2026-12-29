"use client";

import MIcon from "../ui/MIcon";

/**
 * "Live Mobile Feed Preview": how the post card will look in the Pintree feed.
 * `published` (`{ when, views }`, as text) shows a post that is already out.
 */
export default function FeedPreview({ me, form, categoryName, specializedName, published }) {
  const isArticle = form.format === "ARTICLE";
  const name = me?.publicationName || "Your publication";
  const handle = me?.handle ? `@${String(me.handle).replace(/^@/, "")}` : "";
  const thumbnail = form.youtube?.thumbnailUrl;

  return (
    <div className="rounded-xl border border-[#E5E5E5] bg-[#F7F7F7] p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-semibold uppercase tracking-wider text-[#525252]">{published ? "Feed post" : "Live Mobile Feed Preview"}</span>
        <span className="text-[11px] font-medium text-[#777777] bg-white px-2.5 py-0.5 rounded-full border border-[#E5E5E5]">
          {isArticle ? "Article Post" : "YouTube Post"}
        </span>
      </div>

      <article aria-label="Post preview" className="rounded-2xl bg-white border border-[#E5E5E5] p-5 flex flex-col gap-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            {me?.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={me.logoUrl} alt="" className="w-10 h-10 rounded-full object-cover border border-[#E5E5E5]" />
            ) : (
              <span className="w-10 h-10 rounded-full bg-[#204654] text-white flex items-center justify-center text-[15px] font-bold">
                {name.charAt(0).toUpperCase()}
              </span>
            )}
            <div className="flex flex-col min-w-0">
              <span className="text-[14px] font-semibold text-[#131313] leading-tight truncate">{name}</span>
              <span className="text-[12px] text-[#777777] truncate">
                {handle ? `${handle} · ` : ""}
                {published?.when || "Just now"}
              </span>
            </div>
          </div>
          <MIcon name="more_horiz" size={20} className="text-[#777777]" />
        </div>

        {isArticle ? (
          <div className="flex flex-col gap-3">
            <h3 className={`text-[18px] font-semibold leading-snug break-words ${form.headline.trim() ? "text-[#131313]" : "text-[#A3A3A3]"}`}>
              {form.headline.trim() || "Your news headline will appear here"}
            </h3>
            <p className={`text-[13px] leading-relaxed break-words whitespace-pre-line ${form.summary.trim() ? "text-[#525252]" : "text-[#A3A3A3]"}`}>
              {form.summary.trim() || "A brief summary of your story will be displayed here..."}
            </p>
            {form.featuredImage?.url ? (
              <figure className="flex flex-col gap-1.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={form.featuredImage.url}
                  alt={form.imageAltText || ""}
                  className="w-full aspect-video rounded-xl object-cover border border-[#E5E5E5]"
                />
                {form.imageCaption.trim() ? (
                  <figcaption className="text-[11px] text-[#777777]">{form.imageCaption.trim()}</figcaption>
                ) : null}
              </figure>
            ) : (
              <div className="w-full aspect-video rounded-xl bg-[#F5F5F5] border border-[#E5E5E5] flex flex-col items-center justify-center gap-1">
                <MIcon name="image" size={28} className="text-[#A3A3A3]" />
                <span className="text-[12px] text-[#A3A3A3]">Featured image preview (16:9)</span>
              </div>
            )}
            {form.readMode === "EXTERNAL" && form.externalUrl.trim() ? (
              <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#204654]">
                <MIcon name="open_in_new" size={14} /> Read on website
              </span>
            ) : null}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {form.headline.trim() ? (
              <h3 className="text-[18px] font-semibold leading-snug break-words text-[#131313]">{form.headline.trim()}</h3>
            ) : null}
            <p className={`text-[14px] leading-relaxed break-words whitespace-pre-line ${form.summary.trim() ? "text-[#131313]" : "text-[#A3A3A3]"}`}>
              {form.summary.trim() || "Your video news caption will appear here..."}
            </p>
            <div className="relative w-full aspect-video rounded-xl bg-[#131313] flex items-center justify-center overflow-hidden">
              {thumbnail ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={thumbnail} alt="" className="absolute inset-0 w-full h-full object-cover" />
              ) : null}
              <div className="relative w-12 h-12 rounded-full bg-white/90 flex items-center justify-center">
                <MIcon name="play_arrow" size={26} className="text-[#131313]" />
              </div>
            </div>
            {form.youtube?.title ? <span className="text-[12px] text-[#525252] font-medium">{form.youtube.title}</span> : null}
          </div>
        )}

        {categoryName ? (
          <div className="flex flex-col gap-1.5">
            <div className="text-[11px] font-medium text-[#71717A]">Category / Specialized Category</div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-[10px] bg-[#E5EFF1] text-[#204654] font-semibold text-[12px]">{categoryName}</span>
              {specializedName ? (
                <span className="px-2.5 py-1 rounded-[10px] bg-white border border-[#D5E3E7] text-[#365D68] text-[12px] font-medium">
                  {specializedName}
                </span>
              ) : null}
            </div>
          </div>
        ) : null}

        {form.keywords.length ? (
          <div className="flex flex-col gap-1.5">
            <div className="text-[11px] font-medium text-[#71717A]">Keywords</div>
            <div className="flex flex-wrap items-center gap-1.5">
              {form.keywords.map((keyword) => (
                <span key={keyword} className="px-2.5 py-0.5 rounded-full bg-[#F5F5F5] text-[#525252] text-[11px] font-medium">
                  #{keyword}
                </span>
              ))}
            </div>
          </div>
        ) : null}

        {published ? (
          published.views && (
            <span className="pt-3 border-t border-[#E5E5E5] text-[12px] text-[#525252]">{published.views}</span>
          )
        ) : (
          <div className="flex items-center justify-between pt-3 border-t border-[#E5E5E5] text-[#525252]">
            <div className="flex items-center gap-5">
              <span className="inline-flex items-center gap-1.5 text-[12px]">
                <MIcon name="favorite" size={18} />0
              </span>
              <span className="inline-flex items-center gap-1.5 text-[12px]">
                <MIcon name="chat_bubble" size={18} />0
              </span>
              <span className="inline-flex items-center gap-1.5 text-[12px]">
                <MIcon name="share" size={18} />
                Share
              </span>
            </div>
            <span className="text-[11px] text-[#777777]">0 views</span>
          </div>
        )}
      </article>
    </div>
  );
}
