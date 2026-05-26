/**
 * Add / Edit Product dialog — Figma 1080:1457 (empty) + 1562:4657 (filled).
 *
 * Single component, two modes:
 *   - `mode="add"`     → empty fields, header "Add Product"
 *   - `mode="edit"`    → pre-filled from `initial`, header "Edit Product"
 *
 * Field set explicitly matches the design (name / price / stock /
 * category / photos). The type carries `description` + `sku` too; we
 * leave them unchanged on edit and never set them on add. Designer
 * question recorded in phase-6-catalog.md.
 *
 * Photo handling reuses the wizard Step-5 pattern: `apiUpload` per
 * file (90s timeout, closes L5), 5-photo cap, 5MB per file, image/*
 * MIME guard, in-flight cancel via dismissed-IDs set, object-URL
 * cleanup on unmount.
 */

import { ImageUp, Loader2, X } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  KaduDialog,
  KaduDialogContent,
  KaduDialogDescription,
  KaduDialogFooter,
  KaduDialogHeader,
  KaduDialogTitle,
} from "@/components/ui/kadu-dialog";
import { fileToDataUrl } from "@/lib/file-to-data-url";
import { cn } from "@/lib/utils";
import type { AppError } from "@/types/api";
import type {
  CatalogCategory,
  CatalogItem,
  CreateItemPayload,
  UpdateItemPayload,
} from "@/types/catalog";

const MAX_PHOTOS = 5;
const MAX_BYTES = 5 * 1024 * 1024;

interface UploadingItem {
  id: string;
  name: string;
  preview: string;
  error?: string;
}

export interface FormValues {
  name: string;
  /** Dollar string as typed by the user — converted to cents on submit. */
  price: string;
  stock: string;
  categoryId: string;
  photos: string[];
}

interface SubmitPayloadAdd extends CreateItemPayload {
  photos?: string[];
}

interface SubmitPayloadEdit extends UpdateItemPayload {
  photos?: string[];
}

interface AddEditProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "add" | "edit";
  /** Required in edit mode; ignored in add mode. */
  initial?: CatalogItem;
  categories: readonly CatalogCategory[];
  isPending: boolean;
  errorMessage?: string;
  onSubmit: (
    payload: SubmitPayloadAdd | SubmitPayloadEdit,
  ) => void;
}

/** Container — keyed by mode/initial.id from the parent so the inner
 *  body remounts with fresh state when the user opens a different item. */
export function AddEditProductDialog({
  open,
  onOpenChange,
  mode,
  initial,
  categories,
  isPending,
  errorMessage,
  onSubmit,
}: AddEditProductDialogProps) {
  return (
    <KaduDialog open={open} onOpenChange={onOpenChange}>
      <KaduDialogContent size="md" showCloseButton={false}>
        <Body
          key={mode === "edit" ? `edit-${initial?.id ?? ""}` : "add"}
          mode={mode}
          initial={initial}
          categories={categories}
          isPending={isPending}
          errorMessage={errorMessage}
          onCancel={() => onOpenChange(false)}
          onSubmit={onSubmit}
        />
      </KaduDialogContent>
    </KaduDialog>
  );
}

interface BodyProps {
  mode: "add" | "edit";
  initial?: CatalogItem;
  categories: readonly CatalogCategory[];
  isPending: boolean;
  errorMessage?: string;
  onCancel: () => void;
  onSubmit: (
    payload: SubmitPayloadAdd | SubmitPayloadEdit,
  ) => void;
}

function Body({
  mode,
  initial,
  categories,
  isPending,
  errorMessage,
  onCancel,
  onSubmit,
}: BodyProps) {
  const [form, setForm] = useState<FormValues>(() => seedForm(mode, initial));
  const [uploading, setUploading] = useState<UploadingItem[]>([]);
  const [pickerError, setPickerError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Track in-flight uploads the user dismissed so the resolved URL
  // doesn't sneak into `form.photos` after cancel.
  const dismissedRef = useRef<Set<string>>(new Set());
  // Snapshot for the unmount cleanup — see PR-4B's wizard step-5 for
  // why we route through a ref.
  const uploadingRef = useRef<UploadingItem[]>([]);
  useEffect(() => {
    uploadingRef.current = uploading;
  }, [uploading]);
  useEffect(() => {
    return () => {
      for (const item of uploadingRef.current) {
        URL.revokeObjectURL(item.preview);
      }
    };
  }, []);

  const remaining = MAX_PHOTOS - form.photos.length - uploading.length;
  const canSubmit = isFormValid(form) && uploading.length === 0 && !isPending;

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canSubmit) return;
    const priceCents = parsePriceToCents(form.price);
    const stockQty = Math.max(0, Math.floor(Number(form.stock)));
    const base = {
      name: form.name.trim(),
      categoryId: form.categoryId,
      price: priceCents,
      stockQuantity: stockQty,
      photos: form.photos,
    };
    if (mode === "add") {
      onSubmit(base satisfies SubmitPayloadAdd);
    } else {
      onSubmit(base satisfies SubmitPayloadEdit);
    }
  };

  const startUpload = (file: File) => {
    const itemId = `up-${crypto.randomUUID()}`;
    const preview = URL.createObjectURL(file);
    setUploading((prev) => [
      ...prev,
      { id: itemId, name: file.name, preview },
    ]);
    fileToDataUrl(file)
      .then((url) => onUploadSuccess(itemId, preview, url))
      .catch((err: Error) =>
        onUploadError(itemId, {
          code: "UPLOAD_FAILED",
          message: err.message || "Upload failed",
          retryable: false,
          status: 0,
        } satisfies AppError),
      );
  };

  const onUploadSuccess = (itemId: string, preview: string, url: string) => {
    URL.revokeObjectURL(preview);
    if (dismissedRef.current.delete(itemId)) return;
    setForm((prev) => ({ ...prev, photos: [...prev.photos, url] }));
    setUploading((prev) => prev.filter((u) => u.id !== itemId));
  };

  const onUploadError = (itemId: string, err: AppError) => {
    if (dismissedRef.current.delete(itemId)) return;
    setUploading((prev) =>
      prev.map((u) =>
        u.id === itemId ? { ...u, error: err.message || "Upload failed" } : u,
      ),
    );
  };

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    setPickerError(null);
    const list = Array.from(files);
    const accepted: File[] = [];
    for (const file of list) {
      if (!file.type.startsWith("image/")) {
        setPickerError(`"${file.name}" is not an image.`);
        continue;
      }
      if (file.size > MAX_BYTES) {
        setPickerError(`"${file.name}" exceeds the 5 MB limit.`);
        continue;
      }
      accepted.push(file);
    }
    if (accepted.length === 0) return;
    const slice = accepted.slice(0, remaining);
    if (accepted.length > slice.length) {
      setPickerError(`Only ${MAX_PHOTOS} photos allowed.`);
    }
    for (const file of slice) startUpload(file);
  };

  const removePhoto = (url: string) => {
    setForm((prev) => ({
      ...prev,
      photos: prev.photos.filter((p) => p !== url),
    }));
  };

  const dismissUploading = (id: string) => {
    setUploading((prev) => {
      const item = prev.find((u) => u.id === id);
      if (!item) return prev;
      URL.revokeObjectURL(item.preview);
      if (!item.error) dismissedRef.current.add(id);
      return prev.filter((u) => u.id !== id);
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <KaduDialogHeader>
        <KaduDialogTitle>
          {mode === "add" ? "Add Product" : "Edit Product"}
        </KaduDialogTitle>
        <KaduDialogDescription>
          Capture the product details a customer will see in your catalog.
        </KaduDialogDescription>
      </KaduDialogHeader>

      <Field id="product-name" label="Item name">
        {/* Radix Dialog auto-focuses the first focusable element on
            open, so we don't add `autoFocus` here. */}
        <input
          id="product-name"
          type="text"
          required
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="PVC Water Pipe (1 inch, 3m)"
          className={textInputClass}
        />
      </Field>

      <Field id="product-price" label="Price">
        <input
          id="product-price"
          type="text"
          required
          inputMode="decimal"
          value={form.price}
          onChange={(e) => setForm({ ...form, price: e.target.value })}
          placeholder="$0.00"
          className={textInputClass}
        />
      </Field>

      <Field id="product-stock" label="Stock">
        <input
          id="product-stock"
          type="number"
          required
          min={0}
          step={1}
          inputMode="numeric"
          value={form.stock}
          onChange={(e) => setForm({ ...form, stock: e.target.value })}
          placeholder="0"
          className={textInputClass}
        />
      </Field>

      <Field id="product-category" label="Category">
        <select
          id="product-category"
          required
          value={form.categoryId}
          onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
          className={cn(textInputClass, "appearance-none pr-10")}
        >
          <option value="" disabled hidden>
            Select a category
          </option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </Field>

      <div className="flex flex-col gap-2">
        <label className="font-inter text-[14px] font-medium text-kadu-text">
          Photos
        </label>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          aria-label="Add product photos"
          className="sr-only"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <div className="flex flex-wrap items-start gap-3">
          {form.photos.map((url) => (
            <Thumbnail key={url} src={url} onRemove={() => removePhoto(url)} />
          ))}
          {uploading.map((item) => (
            <UploadingThumbnail
              key={item.id}
              item={item}
              onDismiss={() => dismissUploading(item.id)}
            />
          ))}
          {remaining > 0 && (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className={cn(
                "flex size-[80px] flex-col items-center justify-center gap-1",
                "rounded-[8px] border border-dashed border-[#c4c4c4] bg-[#f6f7f9]",
                "transition-colors hover:bg-[#ebecef]",
              )}
            >
              <ImageUp aria-hidden className="size-5 text-[#141b34]" />
              <span className="font-inter text-[11px] font-medium text-[#141b34]">
                Upload
              </span>
            </button>
          )}
        </div>
        {pickerError && (
          <p role="alert" className="font-inter text-[12px] text-kadu-danger">
            {pickerError}
          </p>
        )}
      </div>

      {errorMessage && (
        <p role="alert" className="font-inter text-[13px] text-kadu-danger">
          {errorMessage}
        </p>
      )}

      <KaduDialogFooter>
        <button
          type="button"
          onClick={onCancel}
          disabled={isPending}
          className="rounded-full border border-[#eeeff2] bg-white px-5 py-2 font-geist text-[14px] font-medium text-kadu-text transition-colors hover:bg-[#f6f7f9] disabled:cursor-not-allowed disabled:opacity-60"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!canSubmit}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-kadu-navy px-5 py-2 font-geist text-[14px] font-medium text-white transition-colors hover:bg-kadu-navy-dark disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending && (
            <Loader2 aria-hidden className="size-4 animate-spin" />
          )}
          {isPending ? "Saving…" : "Save"}
        </button>
      </KaduDialogFooter>
    </form>
  );
}

// ─── Sub-components ─────────────────────────────────────────────────────────

interface FieldProps {
  id: string;
  label: string;
  children: React.ReactNode;
}

function Field({ id, label, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={id}
        className="font-inter text-[14px] font-medium text-kadu-text"
      >
        {label}
      </label>
      {children}
    </div>
  );
}

const textInputClass = cn(
  "w-full rounded-[8px] border border-[#eeeff2] bg-white",
  "px-3 py-2 font-geist text-[14px] text-kadu-text",
  "outline-none transition-colors placeholder:text-kadu-description",
  "focus:border-kadu-navy",
);

interface ThumbnailProps {
  src: string;
  onRemove: () => void;
}

function Thumbnail({ src, onRemove }: ThumbnailProps) {
  return (
    <div className="relative">
      <img
        src={src}
        alt=""
        className="size-[80px] rounded-[8px] object-cover"
      />
      <button
        type="button"
        onClick={onRemove}
        aria-label="Remove photo"
        className="absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full bg-white shadow-sm transition-colors hover:bg-[#f6f7f9]"
      >
        <X aria-hidden className="size-3.5 text-kadu-text" />
      </button>
    </div>
  );
}

interface UploadingThumbnailProps {
  item: UploadingItem;
  onDismiss: () => void;
}

function UploadingThumbnail({ item, onDismiss }: UploadingThumbnailProps) {
  return (
    <div className="relative">
      <img
        src={item.preview}
        alt={item.name}
        className="size-[80px] rounded-[8px] object-cover opacity-50"
      />
      <div
        aria-live="polite"
        className="absolute inset-0 flex items-center justify-center rounded-[8px] bg-black/30"
      >
        {item.error ? (
          <span className="px-1 text-center font-inter text-[10px] text-white">
            {item.error}
          </span>
        ) : (
          <Loader2 aria-hidden className="size-5 animate-spin text-white" />
        )}
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label={item.error ? "Dismiss upload error" : "Cancel upload"}
        className="absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full bg-white shadow-sm transition-colors hover:bg-[#f6f7f9]"
      >
        <X aria-hidden className="size-3.5 text-kadu-text" />
      </button>
    </div>
  );
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function seedForm(mode: "add" | "edit", initial?: CatalogItem): FormValues {
  if (mode === "edit" && initial) {
    return {
      name: initial.name,
      price: centsToDollars(initial.price),
      stock: String(initial.stockQuantity),
      categoryId: initial.categoryId,
      photos: [...initial.photos],
    };
  }
  return { name: "", price: "", stock: "", categoryId: "", photos: [] };
}

function centsToDollars(cents: number): string {
  return (cents / 100).toFixed(2);
}

/**
 * Parse a permissive dollar-string ("$12.50", "12.5", "12,500.00") into
 * integer cents. Returns 0 for unparseable input — submit-time guard
 * (`isFormValid`) keeps that case from leaking through.
 */
export function parsePriceToCents(raw: string): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/[^0-9.-]/g, "");
  if (cleaned.length === 0 || cleaned === "-") return 0;
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed)) return 0;
  return Math.round(parsed * 100);
}

/** True when the price string contains at least one digit and parses
 *  to a finite non-negative number. */
function isPriceParseable(raw: string): boolean {
  if (!raw.trim()) return false;
  if (!/\d/.test(raw)) return false;
  const cleaned = raw.replace(/[^0-9.-]/g, "");
  if (cleaned.length === 0 || cleaned === "-") return false;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) && parsed >= 0;
}

export function isFormValid(form: FormValues): boolean {
  if (form.name.trim().length === 0) return false;
  if (form.categoryId.length === 0) return false;
  if (!isPriceParseable(form.price)) return false;
  if (form.stock.trim().length === 0) return false;
  const stockNum = Number(form.stock);
  if (!Number.isFinite(stockNum) || stockNum < 0) return false;
  return true;
}
