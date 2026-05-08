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
}

interface WizardContextValue {
  data: WizardData;
  update: (patch: Partial<WizardData>) => void;
  reset: () => void;
}

const WizardContext = createContext<WizardContextValue | null>(null);

const STORAGE_PREFIX = "kadu_partners_wizard_";

function readFromStorage(key: string): WizardData {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null
      ? (parsed as WizardData)
      : {};
  } catch {
    return {};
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

  const update = useCallback((patch: Partial<WizardData>) => {
    setData((prev) => ({ ...prev, ...patch }));
  }, []);

  const reset = useCallback(() => {
    try {
      sessionStorage.removeItem(storageKey);
    } catch {
      /* ignore */
    }
    setData({});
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
