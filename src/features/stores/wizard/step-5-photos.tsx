/**
 * Wizard Step 5 — Photos. Figma 1383:14243.
 *
 * Storefront photo uploader. Up to 5 images. Drag-and-drop area + file
 * picker; each successful upload swaps to a thumbnail with a remove
 * button. URLs are stored on the wizard payload; the final
 * "Create Store" CTA in the layout submits everything together.
 *
 * Smoke-test backend has no real upload — `fileToDataUrl` encodes each
 * picked file as a data: URL so the wizard payload is self-contained
 * and thumbnails render natively in the browser. Real backend will
 * swap this for an `apiUpload` (90s timeout, closes L5).
 */

import { Image as ImageIcon, ImageUp, Loader2, X } from "lucide-react";
import { useEffect, useRef, useState, type DragEvent } from "react";
import { fileToDataUrl } from "@/lib/file-to-data-url";
import { cn } from "@/lib/utils";
import type { AppError } from "@/types/api";
import { useWizard } from "./wizard-context";

const MAX_PHOTOS = 5;
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB per file

interface UploadingItem {
  id: string;
  name: string;
  /** Object URL for the local preview while uploading. */
  preview: string;
  error?: string;
}

function markError(
  list: UploadingItem[],
  itemId: string,
  message: string,
): UploadingItem[] {
  return list.map((u) => (u.id === itemId ? { ...u, error: message } : u));
}

export function Step5PhotosPage() {
  const { data, update } = useWizard();
  const photos = data.photos ?? [];
  const [uploading, setUploading] = useState<UploadingItem[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [pickerError, setPickerError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // Tracks IDs the user has dismissed while their upload was still
  // in-flight. The promise still resolves; we use this set to skip the
  // photos-array append for cancelled items.
  const dismissedRef = useRef<Set<string>>(new Set());
  // Latest snapshot of `uploading`, captured for the unmount cleanup
  // below. We update via effect (not during render) and read in the
  // cleanup effect's closure.
  const uploadingRef = useRef<UploadingItem[]>([]);
  useEffect(() => {
    uploadingRef.current = uploading;
  }, [uploading]);

  // Revoke any still-in-flight preview object URLs when the user
  // navigates away from Step 5 mid-upload.
  useEffect(() => {
    return () => {
      for (const item of uploadingRef.current) {
        URL.revokeObjectURL(item.preview);
      }
    };
  }, []);

  const remaining = MAX_PHOTOS - photos.length - uploading.length;

  const handleFiles = (files: FileList | File[] | null) => {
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

    for (const file of slice) {
      startUpload(file);
    }
  };

  const startUpload = (file: File) => {
    const itemId = `up-${crypto.randomUUID()}`;
    const preview = URL.createObjectURL(file);
    setUploading((prev) => [...prev, { id: itemId, name: file.name, preview }]);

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
    if (dismissedRef.current.delete(itemId)) {
      // User dismissed this upload while it was in flight — drop the
      // result and skip the photos append.
      return;
    }
    // Functional update — concurrent uploads must each see the latest
    // photos array, otherwise sibling appends clobber each other.
    update((prev) => ({ photos: [...(prev.photos ?? []), url] }));
    setUploading((prev) => prev.filter((u) => u.id !== itemId));
  };

  const onUploadError = (itemId: string, err: AppError) => {
    if (dismissedRef.current.delete(itemId)) {
      // Dismissed before the failure surfaced — nothing to mark.
      return;
    }
    const message = err.message || "Upload failed";
    setUploading((prev) => markError(prev, itemId, message));
  };

  const removePhoto = (url: string) => {
    update((prev) => ({
      photos: (prev.photos ?? []).filter((p) => p !== url),
    }));
  };

  const dismissUploading = (id: string) => {
    setUploading((prev) => {
      const item = prev.find((u) => u.id === id);
      if (!item) return prev;
      URL.revokeObjectURL(item.preview);
      // Only mark as dismissed if this upload is still in flight
      // (no error surfaced yet). Errored items are already terminal.
      if (!item.error) {
        dismissedRef.current.add(id);
      }
      return prev.filter((u) => u.id !== id);
    });
  };

  const onDrop = (e: DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setDragOver(false);
    handleFiles(e.dataTransfer?.files ?? null);
  };

  return (
    <div className="rounded-[16px] bg-kadu-white p-6">
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <ImageIcon aria-hidden className="size-6 text-kadu-text" />
          <p className="font-inter text-[16px] font-medium tracking-[-0.48px] text-kadu-text">
            Storefront Photos
          </p>
        </div>

        {remaining > 0 ? (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragEnter={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragOver={(e) => e.preventDefault()}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            className={cn(
              "flex h-[238px] w-full flex-col items-center justify-center gap-2",
              "rounded-[8px] border border-dashed bg-[#f2f2f2] px-2 py-5",
              "transition-colors",
              dragOver
                ? "border-kadu-navy bg-[#ebecef]"
                : "border-[#c4c4c4] hover:bg-[#ebecef]",
            )}
          >
            <ImageUp aria-hidden className="size-6 text-[#141b34]" />
            <span className="font-inter text-[14px] font-medium tracking-[-0.42px] text-[#141b34]">
              Upload Photo
            </span>
            <span className="font-inter text-[12px] text-kadu-gray">
              Drag &amp; drop or click to browse · {remaining} of {MAX_PHOTOS}{" "}
              remaining
            </span>
          </button>
        ) : (
          <p className="font-inter text-[14px] text-kadu-gray">
            You&apos;ve added the maximum of {MAX_PHOTOS} photos. Remove one to
            replace it.
          </p>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          aria-label="Choose storefront photos"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = "";
          }}
        />

        {pickerError && (
          <p
            role="alert"
            className="font-inter text-[13px] text-kadu-danger"
          >
            {pickerError}
          </p>
        )}

        {(photos.length > 0 || uploading.length > 0) && (
          <ul className="flex flex-wrap gap-4">
            {photos.map((url) => (
              <li
                key={url}
                className="relative h-[211px] w-[169px] overflow-hidden rounded-[16px]"
              >
                <img
                  src={url}
                  alt="Storefront"
                  className="size-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => removePhoto(url)}
                  aria-label="Remove photo"
                  className="absolute right-2 top-2 flex size-8 items-center justify-center rounded-[8px] bg-white/30 backdrop-blur-sm transition-colors hover:bg-white/50"
                >
                  <X aria-hidden className="size-4 text-white" />
                </button>
              </li>
            ))}
            {uploading.map((item) => (
              <li
                key={item.id}
                className="relative h-[211px] w-[169px] overflow-hidden rounded-[16px]"
              >
                <img
                  src={item.preview}
                  alt={item.name}
                  className="size-full object-cover opacity-50"
                />
                <div
                  className="absolute inset-0 flex items-center justify-center bg-black/30"
                  aria-live="polite"
                >
                  {item.error ? (
                    <span className="px-2 text-center font-inter text-[12px] text-white">
                      {item.error}
                    </span>
                  ) : (
                    <Loader2
                      aria-hidden
                      className="size-6 animate-spin text-white"
                    />
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismissUploading(item.id)}
                  aria-label={item.error ? "Dismiss error" : "Cancel upload"}
                  className="absolute right-2 top-2 flex size-8 items-center justify-center rounded-[8px] bg-white/30 backdrop-blur-sm transition-colors hover:bg-white/50"
                >
                  <X aria-hidden className="size-4 text-white" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
