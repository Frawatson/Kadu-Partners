/**
 * Wizard shell — Figma 1382:2312 / 1382:13461 / 1383:13832 / 1383:14023 / 1383:14243.
 *
 * Centred 499px column with the Kadû icon, "Add a new store" heading,
 * "Step N of M: <Title>" subtitle, the step's <Outlet />, and a footer
 * with Cancel + Next/Create Store. Provides the <WizardProvider> so
 * step components can read & write shared form data.
 *
 * Steps 4 (Hours) and 5 (Photos) need a wider canvas than the
 * 499px-pill column used by steps 1-3 — they switch to a max-3xl card.
 */

import { Loader2 } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import {
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { apiClient } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import type { ShopLocation } from "@/types/partner";
import type { AppError } from "@/types/api";
import {
  WIZARD_DAYS,
  useWizard,
  WizardProvider,
  type WizardData,
} from "./wizard-context";
import {
  isStep1Valid,
  isStep2Valid,
  isStep3Valid,
  isStep4Valid,
  isStep5Valid,
} from "./wizard-validators";

interface StepConfig {
  path: string;
  title: string;
  validator: (data: WizardData) => boolean;
  /** Steps 4-5 break out of the 499px pill column for wider content. */
  wide?: boolean;
}

const STEPS: readonly StepConfig[] = [
  {
    path: "/stores/new/step-1",
    title: "Store Details",
    validator: isStep1Valid,
  },
  {
    path: "/stores/new/step-2",
    title: "Contact Information",
    validator: isStep2Valid,
  },
  {
    path: "/stores/new/step-3",
    title: "Locations",
    validator: isStep3Valid,
  },
  {
    path: "/stores/new/step-4",
    title: "Hours",
    validator: isStep4Valid,
    wide: true,
  },
  {
    path: "/stores/new/step-5",
    title: "Photos",
    validator: isStep5Valid,
    wide: true,
  },
];

const TOTAL_DESIGNED_STEPS = 5; // The subtitle reads "Step N of 5".
const SUCCESS_PATH = "/stores/new/success";

/**
 * Map the flat wizard payload to the ShopLocation shape the backend
 * (and our MSW mocks) expect.
 */
function buildSubmitPayload(data: WizardData): Partial<ShopLocation> & {
  category?: string;
  description?: string;
  contactPerson?: string;
  contactEmail?: string;
  contactPhone?: string;
} {
  return {
    name: data.storeName,
    category: data.category,
    description: data.description,
    contactPerson: data.contactPerson,
    contactEmail: data.contactEmail,
    contactPhone: data.contactPhone,
    address: {
      line1: data.addressLine1 ?? "",
      line2: data.addressLine2,
      city: data.city ?? "",
      county: data.state,
      country: data.country ?? "Liberia",
    },
    hours: WIZARD_DAYS.map((day) => {
      const entry = data.hours?.[day];
      return {
        day,
        open: entry?.open ?? false,
        openTime: entry?.openTime,
        closeTime: entry?.closeTime,
      };
    }),
    photos: data.photos ?? [],
  };
}

export function WizardLayout() {
  return (
    <WizardProvider>
      <WizardShell />
    </WizardProvider>
  );
}

function WizardShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const { data, reset } = useWizard();

  const currentIndex = STEPS.findIndex((s) => s.path === location.pathname);
  const currentStep = STEPS[currentIndex] as StepConfig | undefined;
  const isLastWiredStep = currentIndex === STEPS.length - 1;
  const isCurrentValid = currentStep ? currentStep.validator(data) : false;

  const submitMutation = useMutation({
    mutationFn: async (payload: WizardData) => {
      const res = await apiClient.post<ShopLocation>(
        "/stores",
        buildSubmitPayload(payload),
      );
      return res.data;
    },
    onSuccess: () => {
      reset();
      navigate(SUCCESS_PATH, { replace: true });
    },
    onError: (err: AppError) => {
      // Surface via console for now — a real toast/alert lands later.
      console.error("[wizard] submit failed:", err.message);
    },
  });

  const handleCancel = () => {
    reset();
    navigate("/dashboard");
  };

  const handleNext = () => {
    if (!isCurrentValid || !currentStep) return;
    if (isLastWiredStep) {
      submitMutation.mutate(data);
    } else {
      const nextStep = STEPS[currentIndex + 1];
      navigate(nextStep.path);
    }
  };

  // Direct-load on a step path that doesn't exist (e.g. /stores/new/step-9):
  // bounce back to step 1.
  if (!currentStep) {
    return <Navigate to={STEPS[0].path} replace />;
  }

  const stepNumber = currentIndex + 1;
  const ctaLabel = isLastWiredStep ? "Create Store" : "Next";
  const isSubmitting = submitMutation.isPending;

  return (
    <div className="min-h-screen bg-kadu-bg">
      {/* Header */}
      <div className="flex flex-col items-center gap-6 pt-[140px]">
        <img
          src="/kadu-icon.svg"
          alt="Kadû"
          className="h-[53px] w-[53px] rounded-2xl object-contain"
        />
        <div className="flex flex-col items-center gap-4 text-center">
          <h1 className="font-geist text-[26px] font-bold leading-[36px] text-kadu-text">
            Add a new store
          </h1>
          <p className="font-geist text-[14px] leading-5 text-kadu-gray">
            Step {stepNumber} of {TOTAL_DESIGNED_STEPS}: {currentStep.title}
          </p>
        </div>
      </div>

      {/* Form column — narrow (499px) for steps 1-3, wider (max-3xl) for steps 4-5. */}
      <div
        className={cn(
          "mx-auto mt-[44px] flex flex-col gap-6 pb-12",
          "max-w-[calc(100vw-2rem)]",
          currentStep.wide ? "w-full max-w-3xl" : "w-[499px]",
        )}
      >
        <Outlet />

        <div className="flex gap-4">
          <button
            type="button"
            onClick={handleCancel}
            disabled={isSubmitting}
            className={cn(
              "flex-1 rounded-full border border-[#dfdfdf] bg-transparent px-4 py-4",
              "font-geist text-[14px] font-medium text-kadu-text",
              "transition-colors hover:bg-[#fafafa]",
              "disabled:cursor-not-allowed disabled:opacity-60",
            )}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleNext}
            disabled={!isCurrentValid || isSubmitting}
            className={cn(
              "flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-4",
              "font-geist text-[14px] font-medium",
              "transition-colors",
              isCurrentValid && !isSubmitting
                ? "bg-kadu-navy text-white hover:bg-kadu-navy-dark"
                : "bg-[#dfdfdf] text-kadu-description cursor-not-allowed",
            )}
          >
            {isSubmitting && <Loader2 aria-hidden className="size-4 animate-spin" />}
            {isSubmitting ? "Creating…" : ctaLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

