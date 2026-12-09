// Figma directionSegmentedControl（1:1702）：內凹軌道上浮起一顆選中的按鈕
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Option<T extends string> = { value: T; label: string };

export function DirectionSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
  marker,
}: {
  options: Option<T>[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  /** 放在選中項目文字前面的小標記（例如定位圖示） */
  marker?: ReactNode;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex h-9 items-center rounded-full bg-surface px-2 py-1 shadow-segment-track">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={cn(
              "relative flex h-full min-w-0 flex-1 cursor-pointer items-center justify-center px-2.5 text-sm text-text-secondary outline-none",
              on ? "font-bold" : "font-medium",
            )}
          >
            {on && <span aria-hidden="true" className="absolute inset-y-0 -inset-x-1 rounded-full border border-white bg-surface shadow-segment" />}
            <span className="relative flex min-w-0 items-center gap-1">
              {on && marker}
              <span className="truncate leading-[1.5]">{o.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
