// Figma arrivalStatus（1:953）：站名右側的 115×45 膠囊
import { cn } from "@/lib/utils";

export type ArrivalTone = "idle" | "pale" | "active";

const TONE: Record<ArrivalTone, string> = {
  // 一般：灰底凸起
  idle: "border-stroke bg-surface text-text-primary shadow-pill",
  // 即將進站：淺綠
  pale: "border-secondary-surface/20 bg-primary-pale text-text-primary shadow-pill-pale",
  // 停靠中／進站中：主色實心，Figma 用 #F0F0F0 字
  active: "border-primary/20 bg-primary text-surface shadow-pill-active",
};

export function ArrivalStatus({ tone, big, small, srPrefix }: { tone: ArrivalTone; big: string; small?: string; srPrefix?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-[45px] w-[115px] shrink-0 items-center justify-center whitespace-nowrap rounded-[40px] border leading-[1.5]",
        TONE[tone],
      )}
    >
      <span>
        {srPrefix && <span className="sr-only">{srPrefix}</span>}
        <span className={cn(tone === "active" ? "text-base font-bold" : small ? "text-lg font-medium tnum" : "text-sm font-medium")}>{big}</span>
        {small && <span className="ms-1 text-xs font-medium">{small}</span>}
      </span>
    </span>
  );
}
