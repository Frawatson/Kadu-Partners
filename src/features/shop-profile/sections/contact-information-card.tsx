/**
 * Contact Information — store-level contact person + email + phone with
 * the same in-place edit pattern as Business Information.
 */

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Headphones, Mail, Phone, UserCircle2 } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { KaduPillInput } from "@/components/ui/kadu-pill-input";
import { useLocationStore } from "@/stores/location.store";
import type { ShopLocation } from "@/types/partner";
import type { AppError } from "@/types/api";
import { FieldRow, SectionCard } from "./section-card";

interface ContactInformationCardProps {
  store: ShopLocation;
}

interface FormValues {
  contactPerson: string;
  contactEmail: string;
  contactPhone: string;
}

function toFormValues(store: ShopLocation): FormValues {
  return {
    contactPerson: store.contactPerson ?? "",
    contactEmail: store.contactEmail ?? "",
    contactPhone: store.contactPhone ?? "",
  };
}

export function ContactInformationCard({
  store,
}: ContactInformationCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState<FormValues>(() => toFormValues(store));
  const queryClient = useQueryClient();
  const updateLocation = useLocationStore((s) => s.updateLocation);

  const mutation = useMutation({
    mutationFn: async (patch: FormValues) => {
      const res = await apiClient.patch<ShopLocation>(`/stores/${store.id}`, patch);
      return res.data;
    },
    onSuccess: (updated) => {
      updateLocation(store.id, updated);
      queryClient
        .invalidateQueries({ queryKey: ["store", store.id] })
        .catch(() => {
          /* invalidation is best-effort */
        });
      setIsEditing(false);
    },
    onError: (err: AppError) => {
      console.error("[shop-profile] contact info save failed:", err.message);
    },
  });

  const startEdit = () => {
    setForm(toFormValues(store));
    setIsEditing(true);
  };

  const cancel = () => {
    setForm(toFormValues(store));
    setIsEditing(false);
  };

  return (
    <SectionCard
      title="Contact Information"
      icon={<Headphones className="size-6" />}
      onEdit={startEdit}
      isEditing={isEditing}
    >
      {isEditing ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate(form);
          }}
          className="flex flex-col gap-4"
        >
          <div className="grid gap-4 md:grid-cols-2">
            <KaduPillInput
              id="contact-person"
              label="Contact person"
              placeholder="Contact person"
              value={form.contactPerson}
              onValueChange={(v) =>
                setForm((f) => ({ ...f, contactPerson: v }))
              }
              required
            />
            <KaduPillInput
              id="contact-email"
              label="Contact email"
              type="email"
              inputMode="email"
              placeholder="Contact email"
              value={form.contactEmail}
              onValueChange={(v) =>
                setForm((f) => ({ ...f, contactEmail: v }))
              }
            />
            <KaduPillInput
              id="contact-phone"
              label="Contact phone"
              type="tel"
              inputMode="tel"
              placeholder="+231..."
              value={form.contactPhone}
              onValueChange={(v) =>
                setForm((f) => ({ ...f, contactPhone: v }))
              }
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={cancel}
              disabled={mutation.isPending}
              className="rounded-[8px] border border-[#eeeff2] bg-white px-3 py-2 font-inter text-[14px] font-medium text-kadu-text transition-colors hover:bg-[#f6f7f9] disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="rounded-[8px] bg-kadu-navy px-3 py-2 font-inter text-[14px] font-medium text-white transition-colors hover:bg-kadu-navy-dark disabled:opacity-60"
            >
              {mutation.isPending ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-col gap-4">
          <FieldRow
            label="Contact Person"
            icon={<UserCircle2 className="size-6" />}
            value={store.contactPerson}
          />
          <FieldRow
            label="Email"
            icon={<Mail className="size-6" />}
            value={store.contactEmail}
          />
          <FieldRow
            label="Phone"
            icon={<Phone className="size-6" />}
            value={store.contactPhone}
          />
        </div>
      )}
    </SectionCard>
  );
}
