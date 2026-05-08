/**
 * Store Switcher — topbar dropdown listing all of the partner's
 * locations. Frame 1080:2968.
 *
 * Hand-built (no Radix) because adding a runtime dep just for a single
 * menu felt heavy. Behaviour:
 * - Click the trigger to open / close.
 * - Click outside or press Escape to close.
 * - ↓/↑ to move focus through items, Enter to select.
 * - "+ Add Store" navigates to /stores/new.
 *
 * Selecting a store calls `switchLocation` and then invalidates
 * location-scoped queries so subsequent fetches scope to the new store.
 */

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type Ref,
} from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Plus, Store as StoreIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLocationStore } from "@/stores/location.store";
import type { ShopLocation } from "@/types/partner";

const SCOPED_QUERY_KEYS = ["orders", "catalog", "wallet", "dashboard"] as const;

interface StoreSwitcherProps {
  /** Fallback label (partner business name) when no active store exists. */
  fallbackLabel: string;
}

export function StoreSwitcher({ fallbackLabel }: StoreSwitcherProps) {
  const locations = useLocationStore((s) => s.locations);
  const activeLocationId = useLocationStore((s) => s.activeLocationId);
  const switchLocation = useLocationStore((s) => s.switchLocation);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [isOpen, setIsOpen] = useState(false);
  const [focusIndex, setFocusIndex] = useState<number>(-1);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const menuId = useId();

  const activeLocation = locations.find((l) => l.id === activeLocationId);
  const triggerLabel = activeLocation?.name || fallbackLabel;

  // Close on click-outside.
  useEffect(() => {
    if (!isOpen) return;
    function onPointerDown(e: MouseEvent) {
      const target = e.target as Node;
      if (
        menuRef.current?.contains(target) ||
        triggerRef.current?.contains(target)
      ) {
        return;
      }
      setIsOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [isOpen]);

  // Escape closes; arrow keys navigate items.
  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) { // DOM KeyboardEvent — document listener
      if (e.key === "Escape") {
        e.preventDefault();
        setIsOpen(false);
        triggerRef.current?.focus();
        return;
      }
      const total = locations.length + 1; // +1 for "Add Store"
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setFocusIndex((i) => (i + 1) % total);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setFocusIndex((i) => (i - 1 + total) % total);
      } else if (e.key === "Home") {
        e.preventDefault();
        setFocusIndex(0);
      } else if (e.key === "End") {
        e.preventDefault();
        setFocusIndex(total - 1);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, locations.length]);

  // Move DOM focus to the highlighted item.
  useEffect(() => {
    if (!isOpen || focusIndex < 0) return;
    itemRefs.current[focusIndex]?.focus();
  }, [isOpen, focusIndex]);

  const handleSelect = (id: string) => {
    if (id !== activeLocationId) {
      switchLocation(id);
      // Invalidate scoped queries so the next fetch reflects the new
      // active store. Pre-wired for phases 5/6/7 even though those
      // query keys aren't all in use yet.
      for (const key of SCOPED_QUERY_KEYS) {
        queryClient.invalidateQueries({ queryKey: [key] }).catch(() => {
          /* invalidation is best-effort */
        });
      }
    }
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const handleAddStore = () => {
    setIsOpen(false);
    navigate("/stores/new");
  };

  const handleTriggerClick = () => {
    setIsOpen((open) => {
      if (!open) {
        // Focus the active item by default when opening.
        const startIdx = locations.findIndex((l) => l.id === activeLocationId);
        setFocusIndex(startIdx >= 0 ? startIdx : 0);
      }
      return !open;
    });
  };

  const handleTriggerKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if ((e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") && !isOpen) {
      e.preventDefault();
      setIsOpen(true);
      const startIdx = locations.findIndex((l) => l.id === activeLocationId);
      setFocusIndex(startIdx >= 0 ? startIdx : 0);
    }
  };

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={menuId}
        aria-label={`Active store: ${triggerLabel}. Open store switcher.`}
        onClick={handleTriggerClick}
        onKeyDown={handleTriggerKeyDown}
        className="flex w-[223px] items-center gap-1 rounded-lg border border-[#e7e7e7] bg-white px-3 py-2 transition-colors hover:bg-gray-50"
      >
        <StoreIcon aria-hidden className="size-6 text-kadu-text" />
        <span className="flex-1 truncate text-left font-geist text-[12px] font-medium text-kadu-text">
          {triggerLabel}
        </span>
        <ChevronDown
          aria-hidden
          className={cn(
            "size-6 text-kadu-text transition-transform",
            isOpen && "rotate-180",
          )}
        />
      </button>

      {isOpen && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label="Stores"
          className="absolute left-0 top-[calc(100%+4px)] z-30 flex w-[223px] flex-col gap-2 rounded-[8px] border border-[#e7e7e7] bg-white px-3 py-2 shadow-lg"
        >
          {locations.length === 0 ? (
            <p className="px-1 py-1 font-geist text-[12px] text-kadu-gray">
              No stores yet.
            </p>
          ) : (
            locations.map((loc, i) => (
              <StoreOption
                key={loc.id}
                ref={(el) => {
                  itemRefs.current[i] = el;
                }}
                index={i + 1}
                location={loc}
                isActive={loc.id === activeLocationId}
                onSelect={() => handleSelect(loc.id)}
              />
            ))
          )}
          <div className="h-px w-full bg-[#eeeff2]" />
          <button
            ref={(el) => {
              itemRefs.current[locations.length] = el;
            }}
            type="button"
            role="menuitem"
            onClick={handleAddStore}
            className="flex items-center gap-1 rounded-[4px] px-1 py-1 text-left transition-colors hover:bg-[#f6f7f9] focus:bg-[#f6f7f9] focus:outline-none"
          >
            <span aria-hidden className="flex size-6 items-center justify-center text-kadu-description">
              <Plus className="size-4" />
            </span>
            <span className="font-geist text-[12px] font-medium text-kadu-description">
              Add Store
            </span>
          </button>
        </div>
      )}
    </div>
  );
}

interface StoreOptionProps {
  index: number;
  location: ShopLocation;
  isActive: boolean;
  onSelect: () => void;
  ref: Ref<HTMLButtonElement>;
}

function StoreOption({ index, location, isActive, onSelect, ref }: StoreOptionProps) {
  return (
    <button
      ref={ref}
      type="button"
      role="menuitemradio"
      aria-checked={isActive}
      onClick={onSelect}
      className={cn(
        "flex items-center gap-1 rounded-[4px] px-1 py-1 text-left transition-colors",
        "hover:bg-[#f6f7f9] focus:bg-[#f6f7f9] focus:outline-none",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "flex size-6 items-center justify-center rounded-[4px] font-geist text-[14px] font-medium",
          isActive ? "bg-[#ffebd9] text-[#e97007]" : "bg-[#f4f4f4] text-kadu-description",
        )}
      >
        {index}
      </span>
      <span
        className={cn(
          "flex-1 truncate font-geist text-[12px] font-medium",
          isActive ? "text-kadu-text" : "text-kadu-description",
        )}
      >
        {location.name}
      </span>
    </button>
  );
}
