/**
 * KaduDialog — accessible Radix-based dialog wrappers (PR-5B / closes M10).
 *
 * Usage:
 *
 *   <KaduDialog open={open} onOpenChange={setOpen}>
 *     <KaduDialogContent>
 *       <KaduDialogHeader>
 *         <KaduDialogTitle>…</KaduDialogTitle>
 *         <KaduDialogDescription>…</KaduDialogDescription>
 *       </KaduDialogHeader>
 *       …body content…
 *       <KaduDialogFooter>
 *         <button …>Cancel</button>
 *         <button …>Confirm</button>
 *       </KaduDialogFooter>
 *     </KaduDialogContent>
 *   </KaduDialog>
 *
 * Radix gives us focus trap, scroll lock, Escape-to-close, focus return,
 * aria-modal/labelledby/describedby wiring, and portal mounting. We
 * provide design-system styled components on top.
 *
 * `KaduConfirmDialog` is a thin layer for the common
 * "Are you sure? [Cancel] [Confirm]" pattern.
 */

import * as Dialog from "@radix-ui/react-dialog";
import { Loader2, X } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

interface KaduDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}

/** Root + Portal + Overlay wrapper. Render `<KaduDialogContent>` inside. */
export function KaduDialog({ open, onOpenChange, children }: KaduDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      {children}
    </Dialog.Root>
  );
}

interface KaduDialogContentProps extends ComponentProps<typeof Dialog.Content> {
  /** Max-width; defaults to "md" (28rem ≈ 448px). */
  size?: "sm" | "md" | "lg" | "xl";
  /** Render the close (X) button in the top-right corner. Default: true. */
  showCloseButton?: boolean;
}

const SIZE_CLASS: Record<NonNullable<KaduDialogContentProps["size"]>, string> = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-2xl",
  xl: "max-w-3xl",
};

export function KaduDialogContent({
  className,
  size = "md",
  showCloseButton = true,
  children,
  ...rest
}: KaduDialogContentProps) {
  return (
    <Dialog.Portal>
      {/* Scrim */}
      <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
      <Dialog.Content
        className={cn(
          "fixed left-1/2 top-1/2 z-50 w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2",
          "rounded-[16px] bg-white p-6 shadow-xl outline-none",
          SIZE_CLASS[size],
          // Defensive max-height + scroll for tall content (e.g. items list).
          "max-h-[calc(100vh-4rem)] overflow-y-auto",
          className,
        )}
        {...rest}
      >
        {children}
        {showCloseButton && (
          <Dialog.Close
            aria-label="Close"
            className="absolute right-4 top-4 rounded-md p-1 text-kadu-description transition-colors hover:bg-[#f6f7f9] hover:text-kadu-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-kadu-navy"
          >
            <X aria-hidden className="size-4" />
          </Dialog.Close>
        )}
      </Dialog.Content>
    </Dialog.Portal>
  );
}

interface KaduDialogHeaderProps {
  className?: string;
  children: ReactNode;
}

export function KaduDialogHeader({ className, children }: KaduDialogHeaderProps) {
  return <div className={cn("flex flex-col gap-1", className)}>{children}</div>;
}

export function KaduDialogTitle({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <Dialog.Title
      className={cn(
        "font-inter text-[20px] font-semibold tracking-[-0.4px] text-kadu-text",
        className,
      )}
    >
      {children}
    </Dialog.Title>
  );
}

export function KaduDialogDescription({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <Dialog.Description
      className={cn("font-inter text-[14px] text-kadu-description", className)}
    >
      {children}
    </Dialog.Description>
  );
}

export function KaduDialogFooter({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
        className,
      )}
    >
      {children}
    </div>
  );
}

// ─── Confirm Dialog ──────────────────────────────────────────────────────────
// A thin convenience layer for "Are you sure?" prompts.

interface KaduConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  /** Body slot — renders between the description and the footer. */
  children?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** "destructive" turns the confirm button red. */
  variant?: "default" | "destructive";
  /** Async-pending state — disables both buttons + spins the confirm. */
  isPending?: boolean;
  onConfirm: () => void;
  /** Optional max-width (default `md`). */
  size?: "sm" | "md" | "lg" | "xl";
}

export function KaduConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "default",
  isPending = false,
  onConfirm,
  size = "md",
}: KaduConfirmDialogProps) {
  const isDestructive = variant === "destructive";

  return (
    <KaduDialog open={open} onOpenChange={onOpenChange}>
      <KaduDialogContent size={size} showCloseButton={false}>
        <KaduDialogHeader>
          <KaduDialogTitle>{title}</KaduDialogTitle>
          {description && (
            <KaduDialogDescription>{description}</KaduDialogDescription>
          )}
        </KaduDialogHeader>

        {children}

        <KaduDialogFooter>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
            className={cn(
              "rounded-full border border-[#eeeff2] bg-white px-5 py-2",
              "font-geist text-[14px] font-medium text-kadu-text",
              "transition-colors hover:bg-[#f6f7f9]",
              "disabled:cursor-not-allowed disabled:opacity-60",
            )}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isPending}
            className={cn(
              "inline-flex items-center justify-center gap-2 rounded-full px-5 py-2",
              "font-geist text-[14px] font-medium text-white",
              "transition-colors disabled:cursor-not-allowed disabled:opacity-60",
              isDestructive
                ? "bg-kadu-danger hover:bg-[#b91c1c]"
                : "bg-kadu-navy hover:bg-kadu-navy-dark",
            )}
          >
            {isPending && (
              <Loader2 aria-hidden className="size-4 animate-spin" />
            )}
            {isPending ? "Working…" : confirmLabel}
          </button>
        </KaduDialogFooter>
      </KaduDialogContent>
    </KaduDialog>
  );
}
