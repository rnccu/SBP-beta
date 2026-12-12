// Figma arrivalStatus（1:953）：站名右側的 115×45 膠囊
import { cn } from "@/lib/utils";

export type ArrivalTone = "idle" | "pale" | "arriving" | "active";

const TONE: Record<ArrivalTone, string> = {
  // 一般：灰底凸起
  idle: "border-stroke bg-surface text-text-primary shadow-pill",
  // 將進站：綠 3
  pale: "border-white bg-primary-pale text-text-primary shadow-pill-pale",
  // 進站中：綠 2（和路線圖上「下一站」的亮綠點同色）
  arriving: "border-white/60 bg-primary-light text-text-primary shadow-pill-pale",
  // 停靠中：綠 1 實心。Figma 用 #F0F0F0 字，對比只有 1.8:1，改用主要文字色（5.4:1）
  active: "border-primary/20 bg-primary text-text-primary shadow-pill-active",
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
        <span className={cn(tone === "active" || tone === "arriving" ? "text-base font-bold" : small ? "text-lg font-medium tnum" : "text-sm font-medium")}>{big}</span>
        {small && <span className="ms-1 text-xs font-medium">{small}</span>}
      </span>
    </span>
  );
}
