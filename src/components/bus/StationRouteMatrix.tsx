// 站點路線圖（MVP）：以站點為主體，每站一列、站名在左；右邊並排各路線的垂直路線軸（Figma 的內凹軌道＋站點圓點），
// 像一張路線圖而不是表格：沒有格線、表頭或欄框，對齊只靠固定行高與軸線位置。
// 車輛狀態盡量用畫面元素表達，只有軸線頂端的路線圓牌下保留「幾分後發車」的短數字。
//
// 版面：CSS grid 只用來定位（每列等高 ROW）；每條路線的軸線與標示畫在一個絕對定位的覆蓋層，
// 用 gridColumn／gridRow 對齊到那條軸。旁白讀的是站點清單，每站列出各路線狀態（sr-only），覆蓋層對旁白隱藏。
import type { CSSProperties } from "react";
import busIcon from "@/assets/bus/bus.svg";
import progressIng from "@/assets/bus/progress-ing.png";
import stateAtStation from "@/assets/bus/state-at-station.svg";
import type { Route } from "@/data";
import type { Computed } from "@/logic";
import type { LiveBus } from "@/live";
import { cn } from "@/lib/utils";
import { groupSpots, MARK_TEXT, marksOf, spotsOf, stopsOf, type Dir, type Mark } from "./realtime";

export type MatrixVariant = "a" | "b";

const ROW = 52; // 每列高度
const COL = 60; // 每條路線欄寬
const C = ROW / 2; // 站點中心
const DOT = 14; // 一般站點圓點

type Props = {
  routes: { r: Route; c: Computed }[];
  stations: string[];
  dir: Dir;
  buses: LiveBus[] | null;
  variant: MatrixVariant;
};

/** 欄首的短數字：幾分後發車；超過一小時改顯示時刻；1 路顯示班距 */
function headLabel(r: Route, c: Computed): { text: string; sr: string } {
  if (c.isClosed) return { text: "–", sr: "今日已收班或尚未營運" };
  if (r.isDemand) return { text: "~5'", sr: "機動發車，約 5 到 8 分鐘一班" };
  if (!c.bus) return { text: "–", sr: "末班已過" };
  if (c.diff <= 0) return { text: "0'", sr: "即將發車" };
  if (c.diff < 60) return { text: `${c.diff}'`, sr: `${c.diff} 分後發車` };
  return { text: c.bus, sr: `${c.bus} 發車` };
}

export function StationRouteMatrix({ routes, stations, dir, buses, variant }: Props) {
  const rowOf = (s: string) => stations.indexOf(s);
  const cols = routes.map(({ r, c }) => {
    const list = stopsOf(r, dir);
    const rows = list.map(rowOf);
    const mine = buses?.filter((b) => b.no === r.no) ?? [];
    const spots = spotsOf(r, dir, mine);
    const marks = marksOf(list.length, spots);
    const groups = groupSpots(spots);
    // 每一列的狀態（以合併後的列索引）
    const state = new Map<number, Mark>();
    marks.forEach((m, k) => m && state.set(rows[k], m));
    const moving = new Map<number, number>(); // 從第幾列出發 → 車數
    const atStop = new Map<number, number>();
    for (const g of groups) (g.onStop ? atStop : moving).set(rows[g.at], g.count);
    // 正在行駛的段：從本站到下一站
    const legs = groups.filter((g) => !g.onStop).map((g) => ({ from: rows[g.at], to: rows[g.at + 1], count: g.count }));
    return { r, c, list, rows, state, atStop, moving, legs, live: spots.length > 0, head: headLabel(r, c) };
  });

  const grid: CSSProperties = { gridTemplateColumns: `minmax(0,1fr) repeat(${routes.length}, ${COL}px)` };

  return (
    <div className="numo-card px-3 pb-3 pt-4">
      <div className="relative grid" style={grid}>
        {/* 路線圓牌：放在各自軸線的頂端，點了看該路線詳細 */}
        <span aria-hidden="true" />
        {cols.map(({ r, head, live }) => (
            <span key={r.id} className="grid justify-items-center gap-1 pb-2">
              <a
                href={`#route-${r.id}`}
                className={cn(
                  "grid size-9 place-items-center rounded-full border border-white bg-surface text-base font-bold text-text-primary shadow-tag outline-none tnum focus-visible:ring-2 focus-visible:ring-ring",
                  live && "bg-primary-pale",
                )}
              >
                {r.no}
                <span className="sr-only">路，{head.sr}，看詳細</span>
              </a>
              <span aria-hidden="true" className="text-xs font-semibold leading-none text-text-secondary tnum">
                {head.text}
              </span>
            </span>
        ))}

        {/* 站點：每站一列 */}
        <ol role="list" aria-label={dir === "up" ? "去程各站即時動態" : "返程各站即時動態"} className="contents">
        {stations.map((s, i) => (
          <li key={s} className="contents">
            <span className="flex items-center ps-1 pe-2 text-sm font-bold leading-tight text-text-primary" style={{ gridRow: i + 2, gridColumn: 1, height: ROW }}>
              <span className="line-clamp-2">{s}</span>
            </span>
            {cols.map(({ r, list, state, atStop, moving }) => {
              const served = list.includes(s);
              const m = state.get(i);
              const sr = !served
                ? "不停"
                : [atStop.get(i) ? `${MARK_TEXT.stop}${atStop.get(i)! > 1 ? ` ${atStop.get(i)} 台` : ""}` : m && m !== "stop" ? MARK_TEXT[m] : "", moving.get(i) ? "有車駛往下一站" : ""]
                    .filter(Boolean)
                    .join("，") || "停靠站，目前沒有車";
              return (
                <span key={r.id} className="sr-only">
                  ，{r.no} 路{sr}
                </span>
              );
            })}
          </li>
        ))}
        </ol>

        {/* 每條路線的軸線與車輛（覆蓋層） */}
        {cols.map(({ r, c, rows, state, atStop, legs, live }, k) => {
          const first = Math.min(...rows);
          const last = Math.max(...rows);
          const faded = !live;
          return (
            <div
              key={r.id}
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0"
              style={{ gridColumn: `${k + 2} / span 1`, gridRow: `2 / span ${stations.length}`, height: stations.length * ROW }}
            >
              <div className={cn("absolute inset-0 transition-opacity", faded && (c.isClosed ? "opacity-35" : "opacity-60"))}>
                {/* 軌道：起訖站之間，沒停的站只有線穿過 */}
                <span
                  className="absolute left-1/2 w-1 -translate-x-1/2 rounded-full bg-surface shadow-dimple"
                  style={{ top: first * ROW + C, height: (last - first) * ROW }}
                />
                {/* 行駛中的段：綠色材質 */}
                {legs.map((g) => (
                  <LiveLeg key={`${g.from}`} top={g.from * ROW + C} height={(g.to - g.from) * ROW} count={g.count} variant={variant} />
                ))}
                {/* 站點 */}
                {rows.map((row) => (
                  <StationDot key={row} top={row * ROW + C} mark={state.get(row)} here={atStop.get(row) ?? 0} variant={variant} />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <Legend variant={variant} />
    </div>
  );
}

function StationDot({ top, mark, here, variant }: { top: number; mark?: Mark; here: number; variant: MatrixVariant }) {
  const box: CSSProperties = { top: top - DOT / 2, width: DOT, height: DOT, marginLeft: -DOT / 2 };
  if (here > 0) {
    if (variant === "a") {
      // 停靠中：Figma 的發光綠點，外圈脈動
      return (
        <span className="absolute left-1/2 z-[2]" style={{ top: top - 10, width: 20, height: 20, marginLeft: -10 }}>
          <span className="absolute inset-0 rounded-full bg-primary/50 motion-safe:animate-ping" />
          <img src={stateAtStation} alt="" width={66.731} height={66.731} className="absolute max-w-none" style={{ left: -29.42, top: -29.42 }} />
          {here > 1 && <Count n={here} />}
        </span>
      );
    }
    // 方案 B：實心綠點上放公車圖示
    return (
      <span className="absolute left-1/2 z-[2] grid place-items-center rounded-full bg-primary shadow-pill-active" style={{ top: top - 12, width: 24, height: 24, marginLeft: -12 }}>
        <img src={busIcon} alt="" width={12.5} height={12.5} className="brightness-0 invert" />
        {here > 1 && <Count n={here} />}
      </span>
    );
  }
  return (
    <span
      className={cn(
        "absolute left-1/2 z-[1] rounded-full",
        mark === "arriving"
          ? "bg-primary-light shadow-[0_0_8px_var(--color-primary-light)]"
          : mark === "soon"
            ? variant === "a"
              ? "bg-surface ring-2 ring-primary ring-inset"
              : "bg-primary-pale shadow-dimple"
            : "bg-surface shadow-dimple",
      )}
      style={box}
    />
  );
}

function LiveLeg({ top, height, count, variant }: { top: number; height: number; count: number; variant: MatrixVariant }) {
  return (
    <>
      <span className="absolute left-1/2 z-[1] w-1 -translate-x-1/2 overflow-hidden rounded-[12px] shadow-rail" style={{ top, height }}>
        <img
          src={progressIng}
          alt=""
          width={36}
          height={4}
          className="absolute left-1/2 top-1/2 max-w-none -translate-x-1/2 -translate-y-1/2 -rotate-90"
          style={{ width: height, height: 4 }}
        />
      </span>
      {variant === "a" ? (
        // 方案 A：一顆脈動的綠色光點。固定放在離站後半列的位置：
        // 跨過不停靠站的長段（例如 2 路返程 研創中心→好漢坡）若放正中間，會剛好壓在中間那站上，看起來像停在那站
        <span className="absolute left-1/2 z-[3] size-3 -translate-x-1/2 -translate-y-1/2" style={{ top: top + ROW / 2 }}>
          <span className="absolute inset-0 rounded-full bg-primary motion-safe:animate-ping" />
          <span className="absolute inset-0 rounded-full border-2 border-white bg-primary shadow-bus-dot" />
          {count > 1 && <Count n={count} />}
        </span>
      ) : (
        // 方案 B：段中間放公車圖示膠囊
        <span
          className="absolute left-1/2 z-[3] grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white bg-surface px-1.5 py-1 shadow-bus-tag"
          style={{ top: top + ROW / 2 }}
        >
          <img src={busIcon} alt="" width={12.5} height={12.5} />
          {count > 1 && <Count n={count} />}
        </span>
      )}
    </>
  );
}

function Count({ n }: { n: number }) {
  return (
    <span className="absolute -right-2.5 -top-2 z-[4] grid min-w-4 place-items-center rounded-full bg-text-primary px-1 text-[10px] font-bold leading-4 text-white tnum">
      {n}
    </span>
  );
}

/** 圖例：唯一的說明文字，放在表格下方 */
function Legend({ variant }: { variant: MatrixVariant }) {
  const item = "flex items-center gap-1.5";
  return (
    <ul role="list" aria-hidden="true" className="mt-4 flex flex-wrap gap-x-3.5 gap-y-1.5 px-1 text-[11px] text-text-secondary">
      <li className={item}>
        {variant === "a" ? (
          <span className="size-3.5 rounded-full bg-primary shadow-[0_0_6px_var(--color-primary)]" />
        ) : (
          <span className="grid size-4 place-items-center rounded-full bg-primary">
            <img src={busIcon} alt="" width={9} height={9} className="brightness-0 invert" />
          </span>
        )}
        停靠中
      </li>
      <li className={item}>
        <span className="relative h-3.5 w-1 rounded-full bg-primary">
          {variant === "a" ? (
            <span className="absolute left-1/2 top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-primary" />
          ) : null}
        </span>
        {variant === "b" && <img src={busIcon} alt="" width={10} height={10} />}
        行駛中
      </li>
      <li className={item}>
        <span className="size-3 rounded-full bg-primary-light" />
        進站中
      </li>
      <li className={item}>
        <span className={cn("size-3 rounded-full", variant === "a" ? "ring-2 ring-primary ring-inset" : "bg-primary-pale shadow-dimple")} />
        將進站
      </li>
      <li className={item}>
        <span className="size-3 rounded-full bg-surface shadow-dimple opacity-50" />
        淡色：目前沒車
      </li>
      <li className={item}>
        <span className="font-semibold text-text-primary tnum">7'</span>
        幾分後發車
      </li>
    </ul>
  );
}
