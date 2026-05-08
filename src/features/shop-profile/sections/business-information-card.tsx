/**
 * Business Information — read-only details + in-place form swap.
 *
 * Read mode shows Shop Name, Category, Email, Phone, Description.
 * Edit Info → form swap with KaduPillInput / KaduPillSelect; Save
 * PATCHes the active store and reverts to read mode on success.
 */

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  IdCard,
  Mail,
  Menu,
  Notebook,
  Phone,
  ShieldCheck,
  Store,
} from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { KaduPillInput } from "@/components/ui/kadu-pill-input";
import {
  KaduPillSelect,
  type KaduPillSelectOption,
} from "@/components/ui/kadu-pill-select";
import { useLocationStore } from "@/stores/location.store";
import {
  BUSINESS_TYPE_LABELS,
  type BusinessType,
  type ShopLocation,
} from "@/types/partner";
import type { AppError } from "@/types/api";
import { FieldRow, SectionCard } from "./section-card";

const CATEGORY_OPTIONS: readonly KaduPillSelectOption[] = (
  Object.entries(BUSINESS_TYPE_LABELS) as [BusinessType, string][]
).map(([value, label]) => ({ value, label }));

interface BusinessInformationCardProps {
  store: ShopLocation;
}

interface FormValues {
  name: string;
  category: string;
  email: string;
  phone: string;
  description: string;
}

function toFormValues(store: ShopLocation): FormValues {
  return {
    name: store.name ?? "",
    category: store.category ?? "",
    email: store.email ?? "",
    phone: store.phone ?? "",
    description: store.description ?? "",
  };
}

export function BusinessInformationCard({ store }: BusinessInformationCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState<FormValues>(() => toFormValues(store));
  const queryClient = useQueryClient();
  const updateLocation = useLocationStore((s) => s.updateLocation);

  const mutation = useMutation({
    mutationFn: async (patch: FormValues) => {
      const res = await apiClient.patch<ShopLocation>(`/stores/${store.id}`, {
        name: patch.name,
        category: patch.category,
        email: patch.email,
        phone: patch.phone,
        description: patch.description,
      });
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
      console.error("[shop-profile] business info save failed:", err.message);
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

  const categoryLabel = store.category
    ? BUSINESS_TYPE_LABELS[store.category as BusinessType] ?? store.category
    : "";

  return (
    <SectionCard
      title="Business Information"
      icon={<IdCard className="size-6" />}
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
              id="biz-name"
              label="Shop name"
              placeholder="Shop name"
              value={form.name}
              onValueChange={(v) => setForm((f) => ({ ...f, name: v }))}
              required
            />
            <KaduPillSelect
              id="biz-category"
              label="Category"
              placeholder="Category"
              options={CATEGORY_OPTIONS}
              value={form.category}
              onValueChange={(v) => setForm((f) => ({ ...f, category: v }))}
              required
            />
            <KaduPillInput
              id="biz-email"
              label="Email"
              type="email"
              inputMode="email"
              placeholder="Email"
              value={form.email}
              onValueChange={(v) => setForm((f) => ({ ...f, email: v }))}
            />
            <KaduPillInput
              id="biz-phone"
              label="Phone number"
              type="tel"
              inputMode="tel"
              placeholder="+231..."
              value={form.phone}
              onValueChange={(v) => setForm((f) => ({ ...f, phone: v }))}
            />
          </div>
          <label htmlFor="biz-description" className="sr-only">
            Description
          </label>
          <textarea
            id="biz-description"
            placeholder="Description"
            rows={3}
            maxLength={500}
            value={form.description}
            onChange={(e) =>
              setForm((f) => ({ ...f, description: e.target.value }))
            }
            className="resize-none rounded-[8px] border border-[#dfdfdf] bg-white px-4 py-3 font-satoshi text-[14px] text-kadu-text outline-none transition-colors placeholder:text-kadu-description focus:border-kadu-navy"
          />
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
        <div className="flex flex-col gap-4 md:flex-row md:gap-4">
          <div className="flex flex-1 flex-col gap-4">
            <FieldRow
              label="Shop Name"
              icon={<Store className="size-6" />}
              value={store.name}
            />
            <FieldRow
              label="Category"
              icon={<Menu className="size-6" />}
              value={categoryLabel}
            />
            <FieldRow
              label="Email"
              icon={<Mail className="size-6" />}
              value={store.email}
              trailing={
                store.emailVerified ? (
                  <ShieldCheck
                    aria-label="Email verified"
                    className="size-5 text-[#e97007]"
                  />
                ) : null
              }
            />
            <FieldRow
              label="Phone"
              icon={<Phone className="size-6" />}
              value={store.phone}
            />
          </div>
          <div className="flex flex-1 flex-col items-start gap-4 rounded-[8px]">
            <div className="flex items-center gap-1.5">
              <Notebook aria-hidden className="size-6 text-kadu-gray" />
              <span className="font-inter text-[14px] font-medium tracking-[-0.42px] text-kadu-gray">
                Description
              </span>
            </div>
            <p className="w-full font-inter text-[14px] leading-[21px] text-kadu-text">
              {store.description?.trim() ? store.description : "—"}
            </p>
          </div>
        </div>
      )}
    </SectionCard>
  );
}
