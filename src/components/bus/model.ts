// 一條路線「現在」的狀態：所有畫面共用同一份判斷，只是取不同密度的文字。
//   short：站點路線圖圓牌下的短數字（4'、~5'、–）
//   long：路線列表、班表卡用的一句話（4 分後發車、約 5 分鐘一班、末班已過、今日不行駛）
//   big／small：路線頁第一站旁的大字
// 以前這三處各寫了一套判斷（headLabel、statusTag、departureOf），用字與邊界條件都不一致，現在統一從這裡取。
import { BUS_DATA, INFO, INFO_WK, type Info, type Route } from "@/data";
import { toMins, type Computed } from "@/logic";
import type { TagTone } from "./BusInfoTags";

export type RouteStatus = {
  short: string;
  long: string;
  big: string;
  small?: string;
  /** 旁白用的完整說法 */
  sr: string;
  tone: TagTone;
  /** 有沒有在營運（尚未營運、末班已過、今日不行駛都是 false） */
  running: boolean;
};

const off = (text: string): RouteStatus => ({ short: "–", long: text, big: text, sr: text, tone: "default", running: false });

/** 1 路依目前是否尖峰給班距，例如 [5, "約 5 分鐘一班"] */
function demandFreq(now: number): [number, string] {
  const info = INFO.find((i) => i.id === "1");
  const peak = info?.peaks?.some((p) => {
    const [a, b] = p.split("–").map(toMins);
    return now >= a && now <= b;
  });
  const text = info?.freq?.find(([k]) => k === (peak ? "尖峰時段" : "離峰時段"))?.[1] ?? "機動發車";
  return [Number(/\d+/.exec(text)?.[0] ?? 5), text];
}

export function routeStatus(r: Route, c: Computed | null, now: number): RouteStatus {
  if (!c) return off("今日不行駛");
  if (r.isDemand) {
    if (c.isClosed) return off(now < 450 ? "尚未營運" : "末班已過");
    const [n, text] = demandFreq(now);
    return { short: `~${n}'`, long: text, big: `約 ${n} 分`, small: "一班", sr: `機動發車，${text}`, tone: "frequency", running: true };
  }
  if (c.isClosed || !c.bus) return off("末班已過");
  if (c.diff <= 0) return { short: "0'", long: "即將發車", big: "即將", small: "發車", sr: "即將發車", tone: "eta", running: true };
  if (c.diff < 60)
    return { short: `${c.diff}'`, long: `${c.diff} 分後發車`, big: String(c.diff), small: "分後發車", sr: `${c.diff} 分後發車`, tone: "eta", running: true };
  return { short: c.bus, long: `${c.bus} 發車`, big: c.bus, small: "發車", sr: `${c.bus} 發車`, tone: "default", running: true };
}

/** 路線編號（1、2、3），不分平日假日 */
export const ROUTE_NOS = [...new Set(INFO.map((i) => i.no))];

/** 某路線在某種日子的行駛資料與班表資訊；那天不行駛就是 undefined */
export function routeOn(no: string, weekend: boolean): { r: Route; info: Info } | undefined {
  const r = BUS_DATA[weekend ? "weekend" : "weekday"].find((x) => x.no === no);
  const info = (weekend ? INFO_WK : INFO).find((i) => i.no === no);
  return r && info ? { r, info } : undefined;
}

/** 路線網址用編號（#route-2），平日假日同一頁 */
export const routeHref = (no: string) => `#route-${no}`;
