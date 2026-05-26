/**
 * Storefront Photos — full-width row of thumbnails plus an
 * "Upload Photo" button (top-right). Newly-uploaded URLs are appended
 * to the active store via PATCH /stores/:id { photos }.
 *
 * The design has no remove affordance here — that lives in the wizard's
 * Step 5. Removing existing photos is therefore deferred to a later PR.
 */

import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Image as ImageIcon, ImageUp, Loader2 } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { fileToDataUrl } from "@/lib/file-to-data-url";
import { cn } from "@/lib/utils";
import { useLocationStore } from "@/stores/location.store";
import type { ShopLocation } from "@/types/partner";
import type { AppError } from "@/types/api";
import { SectionCard } from "./section-card";

const MAX_BYTES = 5 * 1024 * 1024;

interface StorefrontPhotosCardProps {
  store: ShopLocation;
}

export function StorefrontPhotosCard({ store }: StorefrontPhotosCardProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const queryClient = useQueryClient();
  const updateLocation = useLocationStore((s) => s.updateLocation);

  const patchPhotos = useMutation({
    mutationFn: async (nextPhotos: string[]) => {
      const res = await apiClient.patch<ShopLocation>(`/stores/${store.id}`, {
        photos: nextPhotos,
      });
      return res.data;
    },
    onSuccess: (updated) => {
      updateLocation(store.id, { photos: updated.photos });
      queryClient
        .invalidateQueries({ queryKey: ["store", store.id] })
        .catch(() => {
          /* invalidation is best-effort */
        });
    },
    onError: (err: AppError) => {
      setError(err.message || "Save failed");
    },
  });

  const handleUpload = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError(`"${file.name}" is not an image.`);
      return;
    }
    if (file.size > MAX_BYTES) {
      setError(`"${file.name}" exceeds the 5 MB limit.`);
      return;
    }
    setError(null);
    setIsUploading(true);
    try {
      // Smoke-test backend has no real upload — encode the image as a
      // data URL so it renders directly from store.photos. Real backend
      // will swap this for an apiUpload that returns a CDN URL.
      const dataUrl = await fileToDataUrl(file);
      patchPhotos.mutate([...store.photos, dataUrl]);
    } catch (err) {
      const appErr = err as AppError;
      setError(appErr.message || "Upload failed");
    } finally {
      setIsUploading(false);
    }
  };

  const isBusy = isUploading || patchPhotos.isPending;

  return (
    <SectionCard
      title="Storefront Photos"
      icon={<ImageIcon className="size-6" />}
      action={
        <button
          type="button"
          disabled={isBusy}
          onClick={() => inputRef.current?.click()}
          className="flex h-8 items-center gap-2 rounded-[8px] border border-[#eeeff2] bg-white px-2 py-1.5 font-inter text-[14px] font-medium tracking-[-0.42px] text-[#141b34] transition-colors hover:bg-[#f6f7f9] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isBusy ? (
            <Loader2 aria-hidden className="size-5 animate-spin" />
          ) : (
            <ImageUp aria-hidden className="size-5" />
          )}
          {isBusy ? "Uploading…" : "Upload Photo"}
        </button>
      }
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label="Add a storefront photo"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleUpload(file);
          e.target.value = "";
        }}
      />

      {error && (
        <p
          role="alert"
          className="font-inter text-[13px] text-kadu-danger"
        >
          {error}
        </p>
      )}

      {store.photos.length === 0 ? (
        <p className="font-inter text-[14px] text-kadu-gray">
          No storefront photos yet. Upload your first photo to help shoppers
          recognise your shop.
        </p>
      ) : (
        <ul className="flex flex-wrap gap-4">
          {store.photos.map((url) => (
            <li
              key={url}
              className={cn(
                "relative aspect-[4/3] w-[240px] overflow-hidden rounded-[12px]",
              )}
            >
              <img
                src={url}
                alt="Storefront"
                className="size-full object-cover"
              />
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
