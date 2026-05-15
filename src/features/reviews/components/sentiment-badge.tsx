/**
 * SentimentBadge — small colored pill rendered next to the star row
 * on each review. Sentiment is derived from rating
 * (positive = 4–5★, neutral = 3★, negative = 1–2★).
 */

import { cn } from "@/lib/utils";
import type { Sentiment } from "@/types/review";

interface SentimentBadgeProps {
  sentiment: Sentiment;
  className?: string;
}

const STYLE: Record<Sentiment, { bg: string; text: string; label: string }> = {
  positive: { bg: "bg-[#dcf6dc]", text: "text-[#1f7a3a]", label: "Positive" },
  neutral: { bg: "bg-[#fff1d6]", text: "text-[#a35f00]", label: "Neutral" },
  negative: { bg: "bg-[#fde3e3]", text: "text-[#a31818]", label: "Negative" },
};

export function SentimentBadge({ sentiment, className }: SentimentBadgeProps) {
  const style = STYLE[sentiment];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 font-geist text-[12px] font-medium",
        style.bg,
        style.text,
        className,
      )}
    >
      {style.label}
    </span>
  );
}
