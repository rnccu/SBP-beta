// Figma directionSegmentedControl（1:1702）：內凹軌道上浮起一顆選中的按鈕
import type { KeyboardEvent, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Option<T extends string> = { value: T; label: string };

export function DirectionSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
  marker,
  busy,
}: {
  options: Option<T>[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  /** 放在選中項目文字前面的小標記（例如定位圖示） */
  marker?: ReactNode;
  /** 各方向有沒有車：沒選中的方向有車時，在標籤旁亮綠 1 小點 */
  busy?: Partial<Record<T, boolean>>;
}) {
  // 單選群組的鍵盤操作：Tab 只停在選中的那一個，方向鍵換選項（選取跟著焦點走）
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const i = (options.findIndex((o) => o.value === value) + step + options.length) % options.length;
    onChange(options[i].value);
    e.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')[i]?.focus();
  };
  return (
    <div role="radiogroup" aria-label={label} onKeyDown={onKeyDown} className="flex h-9 items-center rounded-full bg-surface px-2 py-1 shadow-segment-track">
      {options.map((o) => {
        const on = o.value === value;
        const dot = !on && !!busy?.[o.value];
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cn(
              "relative flex h-full min-w-0 flex-1 cursor-pointer items-center justify-center px-2.5 text-sm text-text-secondary rounded-full outline-none focus-visible:ring-2 focus-visible:ring-text-primary",
              on ? "font-bold" : "font-medium",
            )}
          >
            {on && <span aria-hidden="true" className="absolute inset-y-0 -inset-x-1 rounded-full border border-white bg-surface shadow-segment" />}
            <span className="relative flex min-w-0 items-center gap-1">
              {on && marker}
              <span className="truncate leading-[1.5]">{o.label}</span>
              {/* 小綠點的位置一直都在（沒車時透明），所以亮起來時標籤不會位移；選中的項目兩側也一樣寬 */}
              <span
                aria-hidden="true"
                className="size-1.5 shrink-0 rounded-full bg-primary shadow-[0_0_4px_var(--color-primary)] transition-opacity duration-300"
                style={{ opacity: dot ? 1 : 0 }}
              />
              {dot && <span className="sr-only">（這個方向有車）</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}
