/**
 * Wizard context — holds the in-progress "Add new store" form state and
 * persists it to sessionStorage so a refresh resumes on the same step.
 *
 * Storage key is namespaced by partner id so two browser sessions for
 * different partners (rare but possible) don't collide.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useAuthStore } from "@/stores/auth.store";

/**
 * 7 days, in the order shown in the design (Sunday first).
 */
export const WIZARD_DAYS = [
  "SUN",
  "MON",
  "TUE",
  "WED",
  "THU",
  "FRI",
  "SAT",
] as const;

export type WizardDay = (typeof WIZARD_DAYS)[number];

/**
 * Per-day open/close pair. Stored as 24h "HH:MM" so comparisons are
 * lexicographic and the backend gets a stable shape.
 */
export interface WizardHoursEntry {
  open: boolean;
  openTime?: string;
  closeTime?: string;
}

export type WizardHours = Record<WizardDay, WizardHoursEntry>;

/**
 * Seeded into a fresh wizard payload so Step 4 visually mirrors the
 * design (weekends closed, Mon–Fri open 9–5) without requiring the user
 * to flip every weekday toggle. Lives in the context module so the
 * provider can apply it at session-storage read time without pulling in
 * the validator module (would otherwise be a circular import).
 */
export function buildDefaultHours(): WizardHours {
  const closed: WizardHoursEntry = { open: false };
  const weekday: WizardHoursEntry = {
    open: true,
    openTime: "09:00",
    closeTime: "17:00",
  };
  return {
    SUN: { ...closed },
    MON: { ...weekday },
    TUE: { ...weekday },
    WED: { ...weekday },
    THU: { ...weekday },
    FRI: { ...weekday },
    SAT: { ...closed },
  };
}

export interface WizardData {
  // Step 1 — Store Details
  storeName?: string;
  category?: string;
  storeEmail?: string;
  storePhone?: string;
  description?: string;
  // Step 2 — Contact Information
  contactPerson?: string;
  contactEmail?: string;
  contactPhone?: string;
  // Step 3 — Locations / Address
  addressLine1?: string;
  addressLine2?: string;
  direction?: string;
  country?: string;
  city?: string;
  state?: string;
  // Step 4 — Hours (per-day open + start/end)
  hours?: WizardHours;
  // Step 5 — Photos (URLs returned by the upload endpoint)
  photos?: string[];
}

type WizardUpdater =
  | Partial<WizardData>
  | ((prev: WizardData) => Partial<WizardData>);

interface WizardContextValue {
  data: WizardData;
  /**
   * Apply a patch (object) or a function that receives the current
   * data and returns a patch. The function form is required when
   * concurrent updates need to read the latest state — e.g. multiple
   * uploads finishing in parallel and each appending a photo URL.
   */
  update: (patch: WizardUpdater) => void;
  reset: () => void;
}

const WizardContext = createContext<WizardContextValue | null>(null);

const STORAGE_PREFIX = "kadu_partners_wizard_";

function readFromStorage(key: string): WizardData {
  // Hours defaults are seeded so Step 4 shows the weekday-open layout
  // from the start; the user can untouched-click Next if it suits them.
  const seed: WizardData = { hours: buildDefaultHours() };
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return seed;
    const parsed = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return seed;
    const stored = parsed as WizardData;
    return { ...seed, ...stored };
  } catch {
    return seed;
  }
}

interface WizardProviderProps {
  children: ReactNode;
}

/**
 * Initial state is read from sessionStorage once via the `useState`
 * initialiser. The partner id is part of the storage key, but it
 * doesn't change during a session (login/logout fully unmounts the
 * app), so a single initial read is sufficient — no `useEffect` sync
 * needed.
 */
export function WizardProvider({ children }: WizardProviderProps) {
  const partner = useAuthStore((s) => s.partner);
  // Fall back to "anonymous" if there's somehow no partner. RequireAuth
  // would normally redirect first, but the fallback keeps the provider safe.
  const storageKey = `${STORAGE_PREFIX}${partner?.id ?? "anonymous"}`;

  const [data, setData] = useState<WizardData>(() => readFromStorage(storageKey));

  // Persist on every change. JSON.stringify + sessionStorage.setItem is
  // synchronous and fast for small payloads.
  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(data));
    } catch {
      // Storage quota or disabled storage — best effort only.
    }
  }, [storageKey, data]);

  const update = useCallback((patch: WizardUpdater) => {
    setData((prev) => {
      const resolved = typeof patch === "function" ? patch(prev) : patch;
      return { ...prev, ...resolved };
    });
  }, []);

  const reset = useCallback(() => {
    try {
      sessionStorage.removeItem(storageKey);
    } catch {
      /* ignore */
    }
    setData({ hours: buildDefaultHours() });
  }, [storageKey]);

  const value = useMemo<WizardContextValue>(
    () => ({ data, update, reset }),
    [data, update, reset],
  );

  return (
    <WizardContext.Provider value={value}>{children}</WizardContext.Provider>
  );
}

export function useWizard(): WizardContextValue {
  const ctx = useContext(WizardContext);
  if (!ctx) {
    throw new Error("useWizard must be used inside <WizardProvider>");
  }
  return ctx;
}
