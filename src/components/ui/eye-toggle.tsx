/**
 * EyeToggle — show/hide button for password inputs.
 * Used in the suffix slot of `KaduPillInput`.
 */

import { Eye, EyeOff } from "lucide-react";

interface EyeToggleProps {
  visible: boolean;
  onToggle: () => void;
}

export function EyeToggle({ visible, onToggle }: EyeToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="text-kadu-gray hover:text-kadu-navy transition-colors"
      aria-label={visible ? "Hide password" : "Show password"}
    >
      {visible ? (
        <EyeOff className="h-[20px] w-[20px]" />
      ) : (
        <Eye className="h-[20px] w-[20px]" />
      )}
    </button>
  );
}
