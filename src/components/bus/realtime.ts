// 校園公車畫面用的小型 selector：把 data.ts／logic.ts／live.ts 的結果整理成元件要的形狀。
// 不改變那三個檔的行為，只在這裡組合。
import type { Route } from "@/data";
import type { LiveBus } from "@/live";

export type Dir = "up" | "down";
export type Mark = "stop" | "arriving" | "soon";
export const MARK_TEXT: Record<Mark, string> = { stop: "停靠中", arriving: "進站中", soon: "將進站" };
const RANK: Record<Mark, number> = { soon: 1, arriving: 2, stop: 3 };

const ZH_NO: Record<string, string> = { "1": "一", "2": "二", "3": "三" };
/** Figma 的路線名稱寫法：「政大二路」 */
export const routeTitle = (r: Pick<Route, "no">) => `政大${ZH_NO[r.no] ?? r.no}路`;

/** 某方向的停靠站：去程是 stops（含折返站），返程是 down（從折返站開始） */
export const stopsOf = (r: Route, dir: Dir) => (dir === "up" ? r.stops : r.down);
/** 方向切換的標籤：往折返站／往行政大樓 */
export const dirLabel = (r: Route, dir: Dir) => `往${dir === "up" ? r.turn : r.down[r.down.length - 1]}`;

/** 一台車在某方向停靠站列表上的位置：停在第 i 站，或行駛在第 i 站與第 i+1 站之間 */
export type BusSpot = { at: number; onStop: boolean };

export function spotsOf(r: Route, dir: Dir, buses: LiveBus[]): BusSpot[] {
  const list = stopsOf(r, dir);
  const out: BusSpot[] = [];
  for (const b of buses) {
    if (b.no !== r.no || b.dir !== dir) continue;
    const i = list.indexOf(b.stop);
    if (i < 0) continue;
    // 已離開本方向最後一站的車屬於另一個方向，這裡不畫
    if (!b.onStop && i === list.length - 1) continue;
    out.push({ at: i, onStop: b.onStop });
  }
  return out;
}

/**
 * 每一站的即時標示，規則與原本的頁面相同：
 * 車停在 A → A「停靠中」，後兩站「將進站」；車離開 A 往 B → B「進站中」，C「將進站」。
 * 同一站有多種標示時，停靠中 > 進站中 > 將進站。
 */
export function marksOf(count: number, spots: BusSpot[]): (Mark | undefined)[] {
  const marks: (Mark | undefined)[] = [];
  const put = (i: number, m: Mark) => {
    if (i < count && (!marks[i] || RANK[m] > RANK[marks[i]!])) marks[i] = m;
  };
  for (const s of spots) {
    if (s.onStop) {
      put(s.at, "stop");
      put(s.at + 1, "soon");
      put(s.at + 2, "soon");
    } else {
      put(s.at + 1, "arriving");
      put(s.at + 2, "soon");
    }
  }
  return marks;
}

/** 預設顯示哪個方向：返程有車而去程沒有時看返程，否則看去程 */
export function defaultDir(r: Route, buses: LiveBus[] | null): Dir {
  const mine = buses?.filter((b) => b.no === r.no) ?? [];
  const up = spotsOf(r, "up", mine).length;
  const down = spotsOf(r, "down", mine).length;
  return down > 0 && up === 0 ? "down" : "up";
}

/** 同一位置的車合併成一個標示，帶車數 */
export function groupSpots(spots: BusSpot[]) {
  const map = new Map<string, BusSpot & { count: number }>();
  for (const s of spots) {
    const k = `${s.at}-${s.onStop}`;
    const g = map.get(k);
    if (g) g.count++;
    else map.set(k, { ...s, count: 1 });
  }
  return [...map.values()];
}

/**
 * 站點總覽表格的列順序：把各路線在某方向的停靠站合併成一條。
 * 以停靠站最多的路線為骨幹；其他路線多出的站，插在它在自己路線上「下一站」之前
 * （沒有下一站就接在「上一站」之後），所以每條路線在表格裡都是由上往下行駛。
 */
export function mergedStops(routes: Route[], dir: Dir): string[] {
  const lists = routes.map((r) => stopsOf(r, dir)).sort((a, b) => b.length - a.length);
  const order = [...(lists[0] ?? [])];
  for (const list of lists.slice(1)) {
    list.forEach((s, i) => {
      if (order.includes(s)) return;
      const next = list.slice(i + 1).find((x) => order.includes(x));
      const prev = list.slice(0, i).reverse().find((x) => order.includes(x));
      if (next) order.splice(order.indexOf(next), 0, s);
      else if (prev) order.splice(order.indexOf(prev) + 1, 0, s);
      else order.push(s);
    });
  }
  return order;
}
