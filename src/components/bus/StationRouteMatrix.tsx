// 站點路線圖（MVP）：以站點為主體，每站一列、站名在左；右邊並排各路線的垂直路線軸（Figma 的內凹軌道＋站點圓點），
// 像一張路線圖而不是表格：沒有格線、表頭或欄框，對齊只靠固定行高與軸線位置。
// 車輛狀態盡量用畫面元素表達，只有軸線頂端的路線圓牌下保留「幾分後發車」的短數字。
//
// 版面：CSS grid 只用來定位（每列等高 ROW）；每條路線的軸線與標示畫在一個絕對定位的覆蓋層，
// 用 gridColumn／gridRow 對齊到那條軸。旁白讀的是站點清單，每站列出各路線狀態（sr-only），覆蓋層對旁白隱藏。
import type { CSSProperties } from "react";
import { MapPin } from "lucide-react";
import busIcon from "@/assets/bus/bus.svg";
import type { Route } from "@/data";
import type { Computed } from "@/logic";
import type { LiveBus } from "@/live";
import { cn } from "@/lib/utils";
import { groupSpots, MARK_TEXT, marksOf, spotsOf, stopsOf, type Dir, type Mark } from "./realtime";
import { routeHref, routeStatus } from "./model";
import { RouteBadge } from "./RouteBadge";
import { BusMarker, TrailLeg, useTracked, type Spot } from "./BusMarker";
import { MOVE } from "./motion";

const ROW = 52; // 每列高度
const COL = 60; // 每條路線欄寬
const C = ROW / 2; // 站點中心
const DOT = 14; // 一般站點圓點
const ICON = 20; // 站名左邊預留給「離你最近的站」定位圖示的寬度

type Props = {
  routes: { r: Route; c: Computed }[];
  stations: string[];
  dir: Dir;
  buses: LiveBus[] | null;
  now: number;
  /** 下方圖例；介紹頁自己有圖例所以關掉 */
  legend?: boolean;
  /** 離使用者最近的站（有同意定位、且在 300 公尺內才有） */
  here?: string | null;
};

export function StationRouteMatrix({ routes, stations, dir, buses, now, legend = true, here }: Props) {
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
    return { r, c, list, rows, state, atStop, moving, groups, live: spots.length > 0, head: routeStatus(r, c, now) };
  });

  const grid: CSSProperties = { gridTemplateColumns: `minmax(0,1fr) repeat(${routes.length}, ${COL}px)` };

  return (
    <div className="numo-card px-3 pb-3 pt-4">
      <div className="relative grid" style={grid}>
        {/* 路線圓牌：放在各自軸線的頂端，點了看該路線詳細 */}
        <span aria-hidden="true" />
        {cols.map(({ r, head, live }) => (
            <span key={r.id} className="grid justify-items-center gap-1 pb-2">
              <a href={routeHref(r.no)} className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <RouteBadge no={r.no} live={live} off={!head.running} />
                <span className="sr-only">{r.no} 路，{head.sr}，看詳細</span>
              </a>
              <span aria-hidden="true" className="text-xs font-semibold leading-none text-text-secondary tnum">
                {head.short}
              </span>
            </span>
        ))}

        {/* 站點：每站一列 */}
        <ol role="list" aria-label={dir === "up" ? "去程各站即時動態" : "返程各站即時動態"} className="contents">
        {stations.map((s, i) => (
          <li key={s} className="contents">
            <span className="flex items-center ps-1 pe-2 text-sm font-bold leading-tight text-text-primary" style={{ gridRow: i + 2, gridColumn: 1, height: ROW }}>
              {/* 每一站左邊都預留定位圖示的位置（ICON），所以有沒有標示，站名的起點都一樣 */}
              <span className="relative flex min-w-0 items-center" style={{ paddingInlineStart: ICON }}>
                {s === here && (
                  <>
                    {/* 綠底是墊在後面的一層，不佔位置，不會推動站名 */}
                    <span
                      aria-hidden="true"
                      className="absolute -inset-y-1 -start-1 -end-2 rounded-full bg-primary-pale shadow-[inset_0_0_0_1.5px_var(--color-primary)]"
                    />
                    <MapPin aria-hidden="true" className="absolute start-0.5 size-3.5 fill-primary text-text-primary" strokeWidth={2.25} />
                  </>
                )}
                <span className="relative line-clamp-2">{s}</span>
                {s === here && <span className="sr-only">（離你最近的站）</span>}
              </span>
            </span>
            {cols.map(({ r, list, state, atStop, moving }) => {
              const served = list.includes(s);
              const m = state.get(i);
              const sr = !served
                ? "不停"
                : [atStop.get(i) ? `${MARK_TEXT.stop}${atStop.get(i)! > 1 ? ` ${atStop.get(i)} 台` : ""}` : m === "arriving" ? MARK_TEXT.arriving : "", moving.get(i) ? "有車駛往下一站" : ""]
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

        {/* 每條路線的軸線與車輛（覆蓋層）。換方向時整條重建，車不會從另一個方向滑過來 */}
        {cols.map(({ r, c, rows, state, groups, live }, k) => (
          <div
            key={`${r.id}-${dir}`}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0"
            style={{ gridColumn: `${k + 2} / span 1`, gridRow: `2 / span ${stations.length}`, height: stations.length * ROW }}
          >
            <RouteRail rows={rows} state={state} groups={groups} faded={!live} closed={c.isClosed} />
          </div>
        ))}
      </div>

      {legend && <Legend here={!!here} />}
    </div>
  );
}

/** 站的中心 y（以覆蓋層頂端為 0） */
const yOf = (row: number) => row * ROW + C;

/** 一條路線的軸線、站點、綠色路段與車 */
function RouteRail({ rows, state, groups, faded, closed }: { rows: number[]; state: Map<number, Mark>; groups: Spot[]; faded: boolean; closed: boolean }) {
  const buses = useTracked(groups);
  const first = Math.min(...rows);
  const last = Math.max(...rows);
  return (
    <div className={cn("absolute inset-0 transition-opacity", faded && (closed ? "opacity-35" : "opacity-60"))} style={{ transitionDuration: `${MOVE}ms` }}>
      {/* 軌道：起訖站之間，沒停的站只有線穿過 */}
      <span className="absolute left-1/2 w-1 -translate-x-1/2 rounded-full bg-surface shadow-dimple" style={{ top: yOf(first), height: (last - first) * ROW }} />
      {/* 跟在車後的綠色路段：行駛中從出發站長到車的位置；到站後補滿整段再淡出 */}
      {buses.map((b) => {
        // 停在站上的車只有「這次剛開到」才畫（剛打開頁面就停在站上的車沒有走過的路段）
        if (b.leaving || (b.onStop && !b.moved)) return null;
        const from = b.onStop ? b.at - 1 : b.at;
        if (from < 0) return null;
        const top = yOf(rows[from]);
        const length = b.onStop ? yOf(rows[b.at]) - top : ROW / 2;
        return <TrailLeg key={`${b.id}-${from}`} top={top} length={length} fading={b.onStop} />;
      })}
      {/* 站點；行駛中時下一站是淡綠的「進站中」 */}
      {rows.map((row) => (
        <StationDot key={row} top={yOf(row)} mark={state.get(row)} />
      ))}
      {/* 車：停靠在站的中心；行駛中固定在離站後半列（跨過不停靠站的長段若放正中間，會壓在中間那站上） */}
      {buses.map((b) => (
        <BusMarker key={b.id} y={b.onStop ? yOf(rows[b.at]) : yOf(rows[b.at]) + ROW / 2} onStop={b.onStop} count={b.count} entering={b.entering} leaving={b.leaving} />
      ))}
    </div>
  );
}

function StationDot({ top, mark }: { top: number; mark?: Mark }) {
  return (
    <span
      className={cn(
        "absolute left-1/2 z-[1] rounded-full transition-[background-color,box-shadow]",
        mark === "arriving" ? "bg-primary-light shadow-[0_0_8px_var(--color-primary-light)]" : "bg-surface shadow-dimple",
      )}
      style={{ top: top - DOT / 2, width: DOT, height: DOT, marginLeft: -DOT / 2, transitionDuration: `${MOVE}ms` }}
    />
  );
}

/** 圖例：唯一的說明文字，放在路線圖下方 */
function Legend({ here }: { here: boolean }) {
  const item = "flex items-center gap-1.5";
  return (
    <ul role="list" aria-hidden="true" className="mt-4 flex flex-wrap gap-x-3.5 gap-y-1.5 px-1 text-[11px] text-text-secondary">
      {here && (
        <li className={item}>
          <span className="grid size-4 place-items-center rounded-full bg-primary-pale shadow-[inset_0_0_0_1.5px_var(--color-primary)]">
            <MapPin className="size-2.5 fill-primary text-text-primary" strokeWidth={2.5} />
          </span>
          離你最近的站
        </li>
      )}
      <li className={item}>
        <span className="size-3.5 rounded-full bg-primary shadow-[0_0_6px_var(--color-primary)]" />
        停靠中
      </li>
      <li className={item}>
        <span className="h-3.5 w-1 rounded-full bg-primary" />
        <img src={busIcon} alt="" width={10} height={10} />
        行駛中
      </li>
      <li className={item}>
        <span className="size-3 rounded-full bg-primary-light" />
        進站中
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
