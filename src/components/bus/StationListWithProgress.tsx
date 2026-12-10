// Figma stationListWithProgress（1:962）：左側 busStatusBar（路線軸＋車輛位置），右側每站一列 realtimeBusRow＋arrivalStatus
//
// 版面照 Figma：每列 58px、列間 10px＋2px 分隔線＋10px，所以相鄰兩站中心相距 80px，
// 兩站中間的「行駛中」標示剛好落在分隔線的高度（列頂 + 69px）。
// Figma 的 busRouteProgress 是固定 4 站的 SVG；本專案各路線站數不同，改用同樣的內凹陰影以 CSS 逐站組出。
import type { ReactNode } from "react";
import progressIng from "@/assets/bus/progress-ing.png";
import stateAtStation from "@/assets/bus/state-at-station.svg";
import { ArrivalStatus, type ArrivalTone } from "./ArrivalStatus";
import { BusTypeIndicator } from "./BusTypeIndicator";
import { groupSpots, MARK_TEXT, marksOf, type BusSpot, type Mark } from "./realtime";

const ROW = 58; // realtimeBusRow 高度
const CENTER = ROW / 2; // 站點中心
const STEP_GAP = 22; // 列間：10 + 分隔線 2 + 10
const RAIL_X = 15; // 軸線左緣（20px 站點置中於 x=17）

export type Departure = { big: string; small?: string; sr?: string };

type Props = {
  stops: string[];
  spots: BusSpot[];
  /** 第一站右側要顯示的發車資訊（沒有車時才顯示） */
  departure?: Departure;
  /** 每站名稱下方的補充（例如行政大樓的排隊位置） */
  subOf?: (i: number) => ReactNode;
  /** 折返站的索引，標粗 */
  turnIndex?: number;
  labelledBy?: string;
};

const ARRIVAL: Record<Mark, ArrivalTone> = { stop: "active", arriving: "active", soon: "pale" };

export function StationListWithProgress({ stops, spots, departure, subOf, turnIndex, labelledBy }: Props) {
  const marks = marksOf(stops.length, spots);
  const groups = groupSpots(spots);
  const atStop = new Map(groups.filter((g) => g.onStop).map((g) => [g.at, g.count]));
  const moving = new Map(groups.filter((g) => !g.onStop).map((g) => [g.at, g.count]));

  return (
    <ol role="list" aria-labelledby={labelledBy} className="numo-card relative px-4 pb-4 pt-5">
      {/* 整條路線軸：一段連續的內凹線，從第一站中心到最後一站中心 */}
      <span
        aria-hidden="true"
        className="absolute w-1 rounded-full bg-surface shadow-dimple"
        style={{ left: 16 + RAIL_X, top: 20 + CENTER, height: (stops.length - 1) * (ROW + STEP_GAP) }}
      />
      {stops.map((name, i) => {
        const last = i === stops.length - 1;
        const mark = marks[i];
        const nBusHere = atStop.get(i) ?? 0;
        const nBusLeaving = moving.get(i) ?? 0; // 行駛在本站與下一站之間
        const showDeparture = i === 0 && !mark && departure;
        return (
          <li key={`${i}-${name}`} className="relative flex gap-2.5">
            {/* busStatusBar：本站這一段的軸線、站點、車輛 */}
            <div aria-hidden="true" className="relative w-[63px] shrink-0">
              {/* 有車行駛的那一段：從本站中心畫到下一站中心 */}
              {nBusLeaving > 0 && !last && <LiveSegment top={CENTER} height={ROW + STEP_GAP} />}
              <RealtimeBusState here={nBusHere > 0} />
              {nBusHere > 0 && (
                <span className="absolute left-6 z-[3] -translate-y-1/2" style={{ top: CENTER }}>
                  <BusTypeIndicator count={nBusHere} />
                </span>
              )}
              {/* 行駛中只用綠色路段表示，不放公車圖示；多台車在同一段時旁邊標 ×N */}
              {nBusLeaving > 1 && !last && (
                <span className="absolute left-6 z-[3] -translate-y-1/2 text-xs font-bold leading-none text-text-primary tnum" style={{ top: ROW + STEP_GAP / 2 }}>
                  ×{nBusLeaving}
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2 py-1 pe-1 ps-3" style={{ height: ROW }}>
                <span className="grid min-w-0 leading-[1.5]">
                  <span className="truncate text-base font-bold text-text-primary">{name}</span>
                  {i === turnIndex && <span className="sr-only">（折返站）</span>}
                  {subOf?.(i)}
                </span>
                {mark ? (
                  <ArrivalStatus tone={ARRIVAL[mark]} big={MARK_TEXT[mark]} srPrefix="公車" />
                ) : showDeparture ? (
                  <ArrivalStatus tone="idle" big={departure.big} small={departure.small} srPrefix={departure.sr} />
                ) : null}
              </div>
              {!last && <div aria-hidden="true" className="numo-divider my-2.5" />}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** 有車行駛的軸線段：疊上 Figma 的綠色進度材質（原圖為橫向 36×4，轉 90° 後拉長） */
function LiveSegment({ top, height }: { top: number; height: number }) {
  return (
    <span className="absolute z-[1] w-1 overflow-hidden rounded-[12px] shadow-rail" style={{ left: RAIL_X, top, height }}>
      <img
        src={progressIng}
        alt=""
        width={36}
        height={4}
        className="absolute left-1/2 top-1/2 max-w-none -translate-x-1/2 -translate-y-1/2 -rotate-90"
        style={{ width: height, height: 4 }}
      />
    </span>
  );
}

/** Figma realtimeBusState：站點。沒車是內凹圓點，車在站上時換成發光的綠點 */
function RealtimeBusState({ here }: { here: boolean }) {
  return (
    <span className="absolute z-[2] size-5" style={{ left: RAIL_X - 8, top: CENTER - 10 }}>
      <span className="absolute inset-0 rounded-full bg-surface shadow-dimple" />
      {here && (
        // SVG 含光暈，原始尺寸 66.731，圓點位於 (29.42, 29.42)；照 Figma 的 inset -147.1% 對齊
        <img src={stateAtStation} alt="" width={66.731} height={66.731} className="absolute max-w-none" style={{ left: -29.42, top: -29.42 }} />
      )}
    </span>
  );
}
