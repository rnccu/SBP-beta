import { BUS_DATA, type Route } from "./data";

export const toMins = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};
export const pad = (n: number) => String(n).padStart(2, "0");
export const fmt = (mins: number) => `${pad(Math.floor(mins / 60))}:${pad(mins % 60)}`;

export type State = "soon" | "active" | "closed";

export type Computed = {
  queue: string;
  isClosed: boolean;
  diff: number;
  bus: string | null;
  autoCollapsed: boolean;
  later: string[];
  state: State;
};

export function compute(route: Route, isWeekend: boolean, now: number): Computed {
  let queue: string;
  let isClosed = false;
  let diff = 0;
  let bus: string | null = null;
  let autoCollapsed = false;

  if (route.id === "1") {
    queue = "左側隊伍";
    // 1 路營運 07:30–17:55
    if (now < 450 || now > 1075) isClosed = true;
  } else if (!isWeekend) {
    queue = now < 1070 ? "右側隊伍" : route.no === "3" ? "左側隊伍" : "右側隊伍";
  } else {
    queue = "左側隊伍";
  }

  // 發車前 5 分鐘內（含發車後 3 分鐘緩衝）才自動展開
  if (!route.isDemand && route.times) {
    bus = route.times.find((t) => toMins(t) + 3 >= now) ?? null;
    if (bus) {
      diff = toMins(bus) - now;
      if (diff > 5) autoCollapsed = true;
    } else isClosed = true;
  }
  if (isClosed) autoCollapsed = true;

  const later = bus && route.times ? route.times.filter((t) => toMins(t) > toMins(bus!)).slice(0, 2) : [];
  const state: State = isClosed ? "closed" : route.isDemand || diff <= 10 ? "soon" : "active";
  return { queue, isClosed, diff, bus, autoCollapsed, later, state };
}

export function statusOf(route: Route, c: Computed) {
  if (c.isClosed) return "已收班";
  if (route.isDemand) return "營運中";
  if (c.diff < 0) return "發車中";
  if (c.state === "soon") return "即將發車";
  if (c.diff <= 15) return "候車中";
  return "未發車";
}

export const timesOf = (id: string) =>
  [...BUS_DATA.weekday, ...BUS_DATA.weekend].find((r) => r.id === id)?.times ?? [];

// 不該從中間斷開的詞
const WORDS = ["教職員工", "退休人員", "校友", "行政院人事行政總處", "公車動態系統", "欣欣客運", "總務處", "折返站", "無障礙公車", "各班車", "停班", "公告"];
const STOPS = [...new Set(Object.values(BUS_DATA).flat().flatMap((r) => r.stops))].sort((a, b) => b.length - a.length);

/** 時間、時段、站名、「2 路」「5 分鐘」這類詞組不拆行，其餘交給瀏覽器的中文斷行 */
export const TOKEN = new RegExp(
  `(\\d{1,2}:\\d\\d(?:–\\d{1,2}:\\d\\d)?|\\d+\\s?(?:分鐘|路|元|班)|[A-Z]{3}-\\d{4}|${[...STOPS, ...WORDS].join("|")})`,
);
export const tokens = (text: string) => text.split(TOKEN).filter(Boolean);
