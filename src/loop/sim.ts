// 測試時間的模擬位置：照班表發車，每分鐘走一站（2026-12-12 實測 3 路跑一圈約 9 分鐘、9 段）。
// 產生的資料和真實資料長得一樣：折返站只用去程站牌回報，行駛中帶經緯度。
import { INFO, type Route } from "@/data";
import { STOP_COORDS, type LatLon } from "@/geo";
import type { LiveBus } from "@/live";
import { demandPeriods, headway, toMins } from "@/logic";

/** 一分鐘裡有多少時間停在站上 */
const DWELL = 0.3;

/** 今天每一班的發車時間；1 路沒有班表，依尖峰、離峰班距排 */
function departures(r: Route): number[] {
  if (r.times) return r.times.map(toMins);
  const info = INFO.find((i) => i.no === r.no)!;
  return demandPeriods(info).flatMap(({ a, b, peak }) => {
    const every = headway(info, peak).mins;
    return Array.from({ length: Math.ceil((b - a) / every) }, (_, i) => a + i * every);
  });
}

export function simulate(routes: Route[], mins: number): LiveBus[] {
  return routes.flatMap((r) => {
    const T = r.stops.length - 1;
    const loop = [...r.stops, ...r.down.slice(1)];
    return departures(r).flatMap((t): LiveBus[] => {
      const e = mins - t;
      if (e < 0 || e >= loop.length) return [];
      const p = Math.floor(e);
      const on = e - p < DWELL;
      const last = p === loop.length - 1; // 回到行政大樓，停一分鐘後收班
      const base = { id: `sim-${r.no}-${t}`, no: r.no, dir: p <= T ? ("up" as const) : ("down" as const), stop: loop[p] };
      if (on || last) return [{ ...base, onStop: true }];
      const [a, b] = [STOP_COORDS[loop[p]], STOP_COORDS[loop[p + 1]]];
      const f = Math.max(0.05, (e - p - DWELL) / (1 - DWELL));
      return [{ ...base, onStop: false, pos: a.map((v, i) => v + (b[i] - v) * f) as LatLon }];
    });
  });
}
