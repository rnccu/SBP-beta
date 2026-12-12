// Figma arrivalStatus（1:953）：站名右側的 115×45 膠囊
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { FADE } from "./motion";

export type ArrivalTone = "idle" | "pale" | "arriving" | "active";
/** delay：視覺上晚多久換（ms），讓狀態從車的位置往前傳；旁白不延遲 */
export type Arrival = { tone: ArrivalTone; big: string; small?: string; sr?: string; delay?: number };

const TONE: Record<ArrivalTone, string> = {
  // 一般：灰底凸起
  idle: "border-stroke bg-surface text-text-primary shadow-pill",
  // 將進站：綠 3
  pale: "border-white bg-primary-pale text-text-primary shadow-pill-pale",
  // 進站中：綠 2（和路線軸上「下一站」的亮綠點同色）
  arriving: "border-white/60 bg-primary-light text-text-primary shadow-pill-pale",
  // 停靠中：綠 1 實心。Figma 用 #F0F0F0 字，對比只有 1.8:1，改用主要文字色（5.4:1）
  active: "border-primary/20 bg-primary text-text-primary shadow-pill-active",
};
const TEXT: Record<ArrivalTone, string> = { idle: "", pale: "text-sm font-medium", arriving: "text-base font-bold", active: "text-base font-bold" };

/** 內容晚 delay 毫秒才換；等待期間繼續顯示原本的，不會出現空白 */
function useDelayed(value: Arrival | null): Arrival | null {
  const [shown, setShown] = useState(value);
  const key = value && `${value.tone}|${value.big}|${value.small}`;
  const latest = useRef(value);
  latest.current = value;
  useEffect(() => {
    const t = setTimeout(() => setShown(latest.current), latest.current?.delay ?? 0);
    return () => clearTimeout(t);
  }, [key]);
  return shown;
}

/** 換字：舊字先淡出，接著新字淡入，兩組字不會疊在一起糊掉 */
function SwapText({ value }: { value: Arrival }) {
  const [pair, setPair] = useState<{ cur: Arrival; old?: Arrival }>({ cur: value });
  if (pair.cur !== value) {
    // 只有倒數的數字變了（「3 分後」→「2 分後」）就直接換，不做轉場
    const same = pair.cur.tone === value.tone && pair.cur.small === value.small;
    setPair({ cur: value, old: same ? undefined : pair.cur });
  }
  const text = (v: Arrival, cls: string, from: number, ms: number) => (
    <span
      key={`${v.tone}${v.small ?? v.big}`}
      className={cn("col-start-1 row-start-1", cls, v.tone === "idle" ? (v.small ? "text-lg font-medium tnum" : "text-sm font-medium") : TEXT[v.tone])}
      style={{ animationDuration: `${ms}ms`, animationDelay: `${from}ms` }}
    >
      {v.big}
      {v.small && <span className="ms-1 text-xs font-medium">{v.small}</span>}
    </span>
  );
  return (
    <>
      {pair.old && text(pair.old, "swap-out", 0, FADE * 0.35)}
      {text(pair.cur, pair.old ? "swap-in" : "", FADE * 0.2, FADE * 0.6)}
    </>
  );
}

/**
 * 每站固定一個膠囊位置。狀態改變時是同一顆膠囊換底色、換字，不是拿掉再放一顆新的；
 * 沒有狀態時往靠路線軸的左側收起來，有狀態時從同一側長出來。
 */
export function ArrivalSlot({ value }: { value: Arrival | null }) {
  const shown = useDelayed(value);
  // 收起來的過程中保留最後的內容
  const last = useRef(shown);
  if (shown) last.current = shown;
  const v = last.current;
  return (
    <span className="grid h-[45px] w-[115px] shrink-0 place-items-center">
      {/* 旁白讀現在的狀態，不等動畫 */}
      {value && (
        <span className="sr-only">
          {value.sr}
          {value.big}
          {value.small}
        </span>
      )}
      {v && (
        <span
          aria-hidden="true"
          className={cn(
            "grid h-[45px] w-[115px] origin-left place-items-center whitespace-nowrap rounded-[40px] border leading-[1.5]",
            "transition-[opacity,transform,background-color,border-color,box-shadow] ease-out starting:scale-90 starting:opacity-0 motion-reduce:transition-none",
            TONE[v.tone],
            !shown && "scale-90 opacity-0",
          )}
          style={{ transitionDuration: `${FADE}ms` }}
        >
          <SwapText value={v} />
        </span>
      )}
    </span>
  );
}
