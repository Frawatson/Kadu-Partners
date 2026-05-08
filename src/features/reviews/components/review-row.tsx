/**
 * ReviewRow — a single review on the list.
 *
 * Header: initials avatar + reviewer name + relative date + star row.
 * Body:   the review comment.
 * Reply:  optional indented "Reply from your shop" block — read-only in
 *         PR-8A; PR-8B will replace this with the create/edit/delete UI.
 */

import type { Review } from "@/types/review";
import { cn, formatDateTime, getInitials, timeAgo } from "@/lib/utils";
import { RatingStars } from "./rating-stars";

interface ReviewRowProps {
  review: Review;
}

export function ReviewRow({ review }: ReviewRowProps) {
  const initials = getInitials(review.reviewerName);
  return (
    <article className="flex flex-col gap-3 rounded-[8px] bg-white p-5">
      <header className="flex items-start gap-3">
        <Avatar name={review.reviewerName} initials={initials} url={review.avatarUrl} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="font-inter text-[14px] font-semibold text-kadu-text">
            {review.reviewerName}
          </p>
          <time
            dateTime={review.createdAt}
            title={formatDateTime(review.createdAt)}
            className="font-geist text-[12px] text-kadu-description"
          >
            {timeAgo(review.createdAt)}
          </time>
        </div>
        <RatingStars value={review.rating} />
      </header>

      <p className="font-inter text-[14px] leading-relaxed text-kadu-text">
        {review.comment}
      </p>

      {review.reply && (
        <aside
          className={cn(
            "flex flex-col gap-1.5 rounded-[8px] border-l-2 border-kadu-navy bg-[#f6f7f9] p-3",
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="font-geist text-[12px] font-semibold uppercase tracking-wide text-kadu-description">
              Reply from your shop
            </p>
            <time
              dateTime={review.reply.createdAt}
              title={formatDateTime(review.reply.createdAt)}
              className="font-geist text-[12px] text-kadu-description"
            >
              {timeAgo(review.reply.createdAt)}
            </time>
          </div>
          <p className="font-inter text-[13px] leading-relaxed text-kadu-text">
            {review.reply.text}
          </p>
        </aside>
      )}
    </article>
  );
}

interface AvatarProps {
  name: string;
  initials: string;
  url?: string;
}

function Avatar({ name, initials, url }: AvatarProps) {
  if (url) {
    return (
      <img
        src={url}
        alt={`${name}'s avatar`}
        className="size-10 shrink-0 rounded-full object-cover"
      />
    );
  }
  return (
    <span
      aria-hidden
      className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-kadu-navy/10 font-geist text-[14px] font-semibold text-kadu-navy"
    >
      {initials}
    </span>
  );
}
