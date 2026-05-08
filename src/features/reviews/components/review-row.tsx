/**
 * ReviewRow — a single review on the list, with the partner's reply
 * lifecycle inline.
 *
 * Header: initials avatar + reviewer name + relative date + star row.
 * Body:   the review comment.
 * Reply slot:
 *   - no reply yet     → "Reply" button → expands inline form on click.
 *   - reply exists     → indented "Reply from your shop" block + Edit
 *                        and Delete controls.
 *   - editing/creating → inline form (textarea + char counter +
 *                        Cancel + Post/Save) with inline error alert.
 *   - deleting         → KaduConfirmDialog (destructive) overlay.
 *
 * Each row instantiates its own scoped mutations hook so `isPending`
 * + `error` state stays local to the row that triggered them.
 */

import { useState } from "react";
import { Loader2, Pencil, Trash2 } from "lucide-react";
import type { AppError } from "@/types/api";
import type { Review } from "@/types/review";
import { MAX_REPLY_LENGTH } from "@/types/review";
import { cn, formatDateTime, getInitials, timeAgo } from "@/lib/utils";
import { KaduConfirmDialog } from "@/components/ui/kadu-dialog";
import { RatingStars } from "./rating-stars";
import { useReviewReplyMutations } from "../use-review-reply-mutations";

interface ReviewRowProps {
  review: Review;
}

type Mode = "view" | "create" | "edit";

export function ReviewRow({ review }: ReviewRowProps) {
  const initials = getInitials(review.reviewerName);
  const mutations = useReviewReplyMutations(review.id);
  const [mode, setMode] = useState<Mode>("view");
  const [text, setText] = useState<string>("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const openCreate = () => {
    mutations.create.reset();
    setText("");
    setMode("create");
  };
  const openEdit = () => {
    mutations.update.reset();
    setText(review.reply?.text ?? "");
    setMode("edit");
  };
  const cancelForm = () => {
    setMode("view");
    setText("");
    mutations.create.reset();
    mutations.update.reset();
  };

  const submit = () => {
    const trimmed = text.trim();
    if (trimmed.length === 0) return;
    if (mode === "create") {
      mutations.create.mutate(trimmed, {
        onSuccess: () => {
          setMode("view");
          setText("");
        },
      });
    } else if (mode === "edit") {
      mutations.update.mutate(trimmed, {
        onSuccess: () => {
          setMode("view");
        },
      });
    }
  };

  const openDelete = () => {
    mutations.remove.reset();
    setConfirmingDelete(true);
  };
  const confirmDelete = () => {
    mutations.remove.mutate(undefined, {
      onSuccess: () => {
        setConfirmingDelete(false);
      },
    });
  };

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

      {mode === "view" && review.reply && (
        <ReplyBlock
          review={review}
          onEdit={openEdit}
          onDelete={openDelete}
          isDeletePending={mutations.remove.isPending}
        />
      )}
      {mode === "view" && !review.reply && (
        <div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-[8px] border border-[#eeeff2] bg-white px-3 py-1.5 font-geist text-[13px] font-medium text-kadu-text transition-colors hover:bg-[#f6f7f9]"
          >
            Reply
          </button>
        </div>
      )}
      {mode !== "view" && (
        <ReplyForm
          mode={mode}
          text={text}
          onChange={setText}
          onCancel={cancelForm}
          onSubmit={submit}
          isPending={
            mode === "create"
              ? mutations.create.isPending
              : mutations.update.isPending
          }
          error={
            mode === "create"
              ? (mutations.create.error as unknown as AppError | null)
              : (mutations.update.error as unknown as AppError | null)
          }
        />
      )}

      <KaduConfirmDialog
        open={confirmingDelete}
        onOpenChange={(next) => {
          if (!next && !mutations.remove.isPending) setConfirmingDelete(false);
        }}
        title="Delete your reply?"
        description="The customer will no longer see your response. You can post a new reply afterwards."
        confirmLabel="Yes, delete"
        cancelLabel="Cancel"
        variant="destructive"
        isPending={mutations.remove.isPending}
        onConfirm={confirmDelete}
      >
        {mutations.remove.error && (
          <p
            role="alert"
            className="mt-3 rounded-[8px] border border-[#fde3e3] bg-[#fff5f5] p-2 font-geist text-[13px] text-[#a31818]"
          >
            {(mutations.remove.error as unknown as AppError).message}
          </p>
        )}
      </KaduConfirmDialog>
    </article>
  );
}

interface ReplyBlockProps {
  review: Review;
  onEdit: () => void;
  onDelete: () => void;
  isDeletePending: boolean;
}

function ReplyBlock({ review, onEdit, onDelete, isDeletePending }: ReplyBlockProps) {
  if (!review.reply) return null;
  const replyDate = review.reply.updatedAt ?? review.reply.createdAt;
  return (
    <aside className="flex flex-col gap-2 rounded-[8px] border-l-2 border-kadu-navy bg-[#f6f7f9] p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="font-geist text-[12px] font-semibold uppercase tracking-wide text-kadu-description">
          Reply from your shop
          {review.reply.updatedAt && (
            <span
              className="ml-1 font-geist text-[11px] font-normal normal-case tracking-normal"
              title={`Last edited ${formatDateTime(review.reply.updatedAt)}`}
            >
              (edited)
            </span>
          )}
        </p>
        <time
          dateTime={replyDate}
          title={formatDateTime(replyDate)}
          className="font-geist text-[12px] text-kadu-description"
        >
          {timeAgo(replyDate)}
        </time>
      </div>
      <p className="font-inter text-[13px] leading-relaxed text-kadu-text">
        {review.reply.text}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Edit reply to ${review.reviewerName}`}
          className="inline-flex items-center gap-1 rounded-[8px] border border-[#eeeff2] bg-white px-2.5 py-1 font-geist text-[12px] font-medium text-kadu-text transition-colors hover:bg-[#f6f7f9]"
        >
          <Pencil aria-hidden className="size-3.5" />
          Edit
        </button>
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Delete reply to ${review.reviewerName}`}
          disabled={isDeletePending}
          className="inline-flex items-center gap-1 rounded-[8px] border border-[#eeeff2] bg-white px-2.5 py-1 font-geist text-[12px] font-medium text-kadu-text transition-colors hover:bg-[#fff5f5] hover:text-[#a31818] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Trash2 aria-hidden className="size-3.5" />
          Delete
        </button>
      </div>
    </aside>
  );
}

interface ReplyFormProps {
  mode: "create" | "edit";
  text: string;
  onChange: (next: string) => void;
  onCancel: () => void;
  onSubmit: () => void;
  isPending: boolean;
  error: AppError | null;
}

function ReplyForm({
  mode,
  text,
  onChange,
  onCancel,
  onSubmit,
  isPending,
  error,
}: ReplyFormProps) {
  const trimmed = text.trim();
  const canSubmit = trimmed.length > 0 && !isPending;
  const submitLabel = mode === "create" ? "Post reply" : "Save reply";
  return (
    <form
      className="flex flex-col gap-2 rounded-[8px] border border-[#eeeff2] bg-[#fafafa] p-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (canSubmit) onSubmit();
      }}
    >
      <label htmlFor={`reply-${mode}`} className="sr-only">
        Reply text
      </label>
      <textarea
        id={`reply-${mode}`}
        value={text}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Write a reply…"
        maxLength={MAX_REPLY_LENGTH}
        rows={3}
        className={cn(
          "w-full resize-y rounded-[8px] border border-[#eeeff2] bg-white p-2",
          "font-inter text-[13px] text-kadu-text outline-none",
          "focus:border-kadu-navy",
        )}
        disabled={isPending}
      />
      <div className="flex items-center justify-between gap-2">
        <span className="font-geist text-[11px] tabular-nums text-kadu-description">
          {text.length} / {MAX_REPLY_LENGTH}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={isPending}
            className="rounded-[8px] border border-[#eeeff2] bg-white px-3 py-1.5 font-geist text-[12px] font-medium text-kadu-text transition-colors hover:bg-[#f6f7f9] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="inline-flex items-center justify-center gap-1.5 rounded-[8px] bg-kadu-navy px-3 py-1.5 font-geist text-[12px] font-medium text-white transition-colors hover:bg-kadu-navy-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending && <Loader2 aria-hidden className="size-3.5 animate-spin" />}
            {isPending ? "Saving…" : submitLabel}
          </button>
        </div>
      </div>
      {error && (
        <p
          role="alert"
          className="rounded-[8px] border border-[#fde3e3] bg-[#fff5f5] p-2 font-geist text-[12px] text-[#a31818]"
        >
          {error.message}
        </p>
      )}
    </form>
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
