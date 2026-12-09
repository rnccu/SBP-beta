// Figma busInfoTags（1:871）：路線列下方的小膠囊標籤
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type TagTone = "default" | "frequency" | "eta";

const TONE: Record<TagTone, string> = {
  // DayType／一般：灰底
  default: "bg-surface shadow-tag",
  // Frequency：淺綠
  frequency: "bg-secondary-surface/40 shadow-tag-strong",
  // ETA：Figma 用 rgba(183,233,233,.5) 的青綠；未列入色票，改用 primary-light 淡色
  eta: "bg-primary-light/40 shadow-tag-strong",
};

export function BusInfoTag({ tone = "default", children }: { tone?: TagTone; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center whitespace-nowrap rounded-full border border-white px-2 py-1 text-[10px] font-medium leading-3 tnum",
        "text-text-secondary",
        TONE[tone],
      )}
    >
      {children}
    </span>
  );
}

export function BusInfoTags({ children }: { children: ReactNode }) {
  return <span className="flex flex-wrap items-center gap-1.5">{children}</span>;
}
