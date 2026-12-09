// Figma departureSchedule（952:26479）：內凹框裡的「下一班」大字，加上可橫向捲動的時間軸。
// 每 10 分鐘一格（28px），整點標粗；有班表的路線每班一根綠條，1 路標尖峰／離峰區段。
// 時間軸只給視覺看；完整時刻另外列在下方可展開的清單，旁白與想看精確時間的人都讀那份。
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { fmt, pad, toMins } from "@/logic";
import { BusInfoTag } from "./BusInfoTags";

const PX = 2.8; // 每分鐘寬度：10 分鐘 = 28px

type Props = {
  /** 有班表的路線 */
  times?: string[];
  /** 1 路：服務時間與尖峰時段 */
  hours?: [string, string];
  peaks?: string[];
  freq?: [string, string][];
  now: number;
  /** 看的是今天的班表；不是的話不標下一班與已過 */
  live: boolean;
};

export function DepartureSchedule({ times, hours, peaks, freq, now, live }: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  const mins = times?.map(toMins) ?? [];
  const first = times ? mins[0] : toMins(hours![0]);
  const last = times ? mins[mins.length - 1] : toMins(hours![1]);
  const start = Math.floor(first / 10) * 10 - 10;
  const end = Math.ceil(last / 10) * 10 + 10;
  const x = (m: number) => (m - start) * PX;

  const nextIdx = live && times ? mins.findIndex((m) => m + 3 >= now) : -1;
  const inService = live && now >= first && now <= last;
  const peakNow = live && peaks?.some((p) => {
    const [a, b] = p.split("–").map(toMins);
    return now >= a && now <= b;
  });
  const freqText = (k: string) => freq?.find(([n]) => n === k)?.[1].replace("約 ", "") ?? "";

  // 打開時把「現在」捲到左側附近
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const target = live ? x(Math.min(Math.max(now, start), end)) - 56 : 0;
    el.scrollLeft = Math.max(0, target);
  }, [live, start, end]);

  let label: string;
  let big: string;
  let tag: string | null = null;
  if (times) {
    if (nextIdx >= 0) {
      label = "下一班";
      big = times[nextIdx];
    } else if (live) {
      label = "今日班次";
      big = "末班已過";
    } else {
      label = "首班";
      big = times[0];
    }
  } else if (inService) {
    label = "目前";
    big = "機動發車";
    tag = peakNow ? `尖峰（${freqText("尖峰時段")}）` : `離峰（${freqText("離峰時段")}）`;
  } else {
    label = live && now > last ? "今日班次" : "首班";
    big = live && now > last ? "末班已過" : hours![0];
  }

  const ticks: number[] = [];
  for (let m = start; m <= end; m += 10) ticks.push(m);

  return (
    <div className="grid gap-3">
      <div className="overflow-hidden rounded-[20px] bg-surface pt-3 shadow-crater">
        <div className="flex flex-wrap items-center gap-x-3 px-4">
          <span className="grid leading-[1.5]">
            <span className="text-xs text-text-secondary">{label}</span>
            <span className="text-[30px] font-bold leading-tight text-text-primary tnum">{big}</span>
          </span>
          {tag && <BusInfoTag tone="frequency">{tag}</BusInfoTag>}
        </div>

        <div ref={scroller} aria-hidden="true" className="mt-2 overflow-x-auto overscroll-x-contain pb-3 [scrollbar-width:thin]">
          <div className="relative mx-4 h-[61px]" style={{ width: x(end) }}>
            {ticks.map((m) => {
              const hour = m % 60 === 0;
              return (
                <span key={m} className="absolute top-0 grid justify-items-center" style={{ left: x(m), transform: "translateX(-50%)" }}>
                  <span className={cn("text-[10px] font-medium leading-[1.5] tnum", hour ? "font-semibold text-text-primary" : "text-neutral-02")}>
                    {hour ? pad(Math.floor(m / 60) % 24) : pad(m % 60)}
                  </span>
                  <span className="mt-1 h-9 w-px bg-track" />
                </span>
              );
            })}

            {/* 1 路：服務時間為離峰底色，尖峰時段疊深一階 */}
            {!times && (
              <span className="absolute top-[22px] h-9 rounded-md bg-secondary-surface/50" style={{ left: x(first), width: x(last) - x(first) }} />
            )}
            {peaks?.map((p) => {
              const [a, b] = p.split("–").map(toMins);
              const past = live && now > b;
              return (
                <span
                  key={p}
                  className={cn("absolute top-[22px] h-9 rounded-md bg-primary-light/70", past && "opacity-40")}
                  style={{ left: x(a), width: x(b) - x(a) }}
                />
              );
            })}

            {times?.map((t, i) => {
              const past = live && mins[i] + 3 < now;
              return (
                <span
                  key={t}
                  className={cn(
                    "absolute top-[22px] h-9 w-[3px] -translate-x-1/2 rounded-full bg-primary",
                    i === nextIdx && "w-[5px] shadow-[0_0_8px_var(--color-primary)]",
                    past && "opacity-30",
                  )}
                  style={{ left: x(mins[i]) }}
                />
              );
            })}

            {live && now >= start && now <= end && (
              <span className="absolute top-[18px] h-11 w-0.5 -translate-x-1/2 rounded-full bg-error" style={{ left: x(now) }} />
            )}
          </div>
        </div>
      </div>

      <ul role="list" aria-hidden="true" className="flex flex-wrap gap-x-4 gap-y-1 px-1 text-xs text-text-secondary">
        {times ? (
          <li className="flex items-center gap-2">
            <i className="h-3 w-[3px] rounded-full bg-primary" />
            發車時段
          </li>
        ) : (
          <>
            <li className="flex items-center gap-2">
              <i className="size-3 rounded-full bg-primary-light/70" />
              尖峰（{freqText("尖峰時段")}）
            </li>
            <li className="flex items-center gap-2">
              <i className="size-3 rounded-full bg-secondary-surface/50" />
              離峰（{freqText("離峰時段")}）
            </li>
          </>
        )}
        {live && (
          <li className="flex items-center gap-2">
            <i className="h-3 w-0.5 rounded-full bg-error" />
            現在 {fmt(now)}
          </li>
        )}
      </ul>

      <FullList times={times} peaks={peaks} now={now} live={live} nextIdx={nextIdx} />
    </div>
  );
}

/** 完整時刻（可展開）：時間軸看不出精確分鐘，這份清單是給要對時間與旁白使用者的 */
function FullList({ times, peaks, now, live, nextIdx }: { times?: string[]; peaks?: string[]; now: number; live: boolean; nextIdx: number }) {
  const items = times ?? peaks ?? [];
  return (
    <details className="group select-text">
      <summary className="flex cursor-pointer list-none items-center gap-1 px-1 text-sm font-medium text-text-secondary [&::-webkit-details-marker]:hidden">
        <span className="transition-transform group-open:rotate-90" aria-hidden="true">›</span>
        {times ? "完整時刻表" : "尖峰時段"}
      </summary>
      <ul role="list" className={cn("mt-2 grid gap-1.5", times ? "grid-cols-[repeat(auto-fill,minmax(4rem,1fr))]" : "grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))]")}>
        {items.map((t, i) => {
          const [a, b] = t.split("–").map(toMins);
          const end = b ?? a + 3;
          const past = live && end < now;
          const cur = times ? i === nextIdx : live && now >= a && now <= end;
          return (
            <li
              key={t}
              className={cn(
                "rounded-full py-1.5 text-center text-sm tnum",
                cur ? "bg-primary font-bold text-text-primary shadow-tag-strong" : past ? "text-text-tertiary" : "bg-surface text-text-primary shadow-tag",
              )}
            >
              {cur && <span className="sr-only">{times ? "下一班 " : "目前尖峰 "}</span>}
              <span aria-hidden={!times}>{t}</span>
              {!times && <span className="sr-only">{t.replace("–", " 至 ")}</span>}
              {past && <span className="sr-only">，已過</span>}
            </li>
          );
        })}
      </ul>
    </details>
  );
}
