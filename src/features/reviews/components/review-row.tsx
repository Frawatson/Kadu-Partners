/**
 * ReviewRow — Figma 1258:20332 row treatment.
 *
 * Header:   avatar · reviewer name · "·" · Order #ref · absolute date
 * Meta row: star row · sentiment pill
 * Body:     review comment
 * Reply slot:
 *   - reply exists  → gray "Your Reply" box with the text + Edit / Delete controls.
 *   - no reply yet  → rounded outlined "Reply" pill that expands the form.
 *   - editing/      → inline form (textarea + char counter + Cancel + Post/Save)
 *     creating         with inline error alert.
 *   - deleting     → KaduConfirmDialog (destructive) overlay.
 *
 * Each row instantiates its own scoped mutations hook so `isPending`
 * + `error` state stays local to the row that triggered them.
 */

import { useState } from "react";
import { Loader2, Pencil, Trash2 } from "lucide-react";
import type { AppError } from "@/types/api";
import type { Review } from "@/types/review";
import { MAX_REPLY_LENGTH, ratingToSentiment } from "@/types/review";
import { cn, formatDate, formatDateTime, getInitials } from "@/lib/utils";
import { KaduConfirmDialog } from "@/components/ui/kadu-dialog";
import { RatingStars } from "./rating-stars";
import { SentimentBadge } from "./sentiment-badge";
import { useReviewReplyMutations } from "../use-review-reply-mutations";

interface ReviewRowProps {
  review: Review;
}

type Mode = "view" | "create" | "edit";

export function ReviewRow({ review }: ReviewRowProps) {
  const initials = getInitials(review.reviewerName);
  const sentiment = ratingToSentiment(review.rating);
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
    <article className="flex flex-col gap-3 rounded-[12px] bg-white p-5">
      <header className="flex items-start gap-3">
        <Avatar name={review.reviewerName} initials={initials} url={review.avatarUrl} />
        <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <p className="font-inter text-[14px] font-semibold text-kadu-text">
            {review.reviewerName}
          </p>
          {review.orderReference && (
            <>
              <span aria-hidden className="text-kadu-description">
                ·
              </span>
              <p className="font-geist text-[13px] text-kadu-description">
                Order #{review.orderReference}
              </p>
            </>
          )}
        </div>
        <time
          dateTime={review.createdAt}
          title={formatDateTime(review.createdAt)}
          className="shrink-0 font-geist text-[12px] text-kadu-description"
        >
          {formatDate(review.createdAt)}
        </time>
      </header>

      <div className="flex items-center gap-2">
        <RatingStars value={review.rating} />
        <SentimentBadge sentiment={sentiment} />
      </div>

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
            className="inline-flex items-center gap-2 rounded-full border border-[#eeeff2] bg-white px-5 py-1.5 font-geist text-[13px] font-medium text-kadu-text transition-colors hover:bg-[#f6f7f9]"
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
  return (
    <aside className="flex flex-col gap-2 rounded-[8px] bg-[#f6f7f9] p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="font-geist text-[12px] font-medium text-kadu-description">
          Your Reply
          {review.reply.updatedAt && (
            <span
              className="ml-1 font-geist text-[11px] font-normal text-kadu-description"
              title={`Last edited ${formatDateTime(review.reply.updatedAt)}`}
            >
              (edited)
            </span>
          )}
        </p>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Edit reply to ${review.reviewerName}`}
            className="inline-flex items-center gap-1 rounded-[6px] border border-transparent px-2 py-1 font-geist text-[12px] font-medium text-kadu-description transition-colors hover:border-[#eeeff2] hover:bg-white hover:text-kadu-text"
          >
            <Pencil aria-hidden className="size-3.5" />
            Edit
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Delete reply to ${review.reviewerName}`}
            disabled={isDeletePending}
            className="inline-flex items-center gap-1 rounded-[6px] border border-transparent px-2 py-1 font-geist text-[12px] font-medium text-kadu-description transition-colors hover:border-[#fde3e3] hover:bg-[#fff5f5] hover:text-[#a31818] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Trash2 aria-hidden className="size-3.5" />
            Delete
          </button>
        </div>
      </div>
      <p className="font-inter text-[13px] leading-relaxed text-kadu-text">
        {review.reply.text}
      </p>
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
            className="rounded-full border border-[#eeeff2] bg-white px-4 py-1.5 font-geist text-[12px] font-medium text-kadu-text transition-colors hover:bg-[#f6f7f9] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-kadu-navy px-4 py-1.5 font-geist text-[12px] font-medium text-white transition-colors hover:bg-kadu-navy-dark disabled:cursor-not-allowed disabled:opacity-60"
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
      className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-[#dde6ff] font-geist text-[14px] font-semibold text-[#1d3fa8]"
    >
      {initials}
    </span>
  );
}
