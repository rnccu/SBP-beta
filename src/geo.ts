// 依使用者位置決定首頁預設打開去程或返程。
//
// 也用來在路線圖上標出「離你最近的站」。
//
// 站牌座標來源：
// - 行政大樓、百年樓、山居學習中心、自強十舍、研創中心、六期運動場：Sami 提供（2026-12-09，實地座標）
// - 藝文中心、好漢坡：OpenStreetMap 的 bus_stop 節點（© OpenStreetMap contributors，ODbL），2026-12-09 以 Overpass API 查詢；同名站有兩個站牌時取平均
// - 自強一二三舍：OSM 沒有同名站牌，暫用最近的「大草坪(自強宿舍)」站牌，之後可以實地校正
import type { Dir } from "@/components/bus/realtime";

export const STOP_COORDS: Record<string, [lat: number, lon: number]> = {
  行政大樓: [24.986389, 121.574778],
  百年樓: [24.9825, 121.573417],
  藝文中心: [24.98131, 121.57204],
  好漢坡: [24.98035, 121.5704],
  自強一二三舍: [24.97839, 121.574],
  山居學習中心: [24.979472, 121.570694],
  自強十舍: [24.98, 121.57175],
  研創中心: [24.979778, 121.5745],
  六期運動場: [24.979972, 121.577167],
};

/** Sami 提供、但不是現有站名的座標：先記下來不使用（國際大樓離藝文中心的 OSM 站牌約 25 公尺，待確認是不是同一站） */
export const EXTRA_COORDS: Record<string, [lat: number, lon: number]> = {
  國際大樓: [24.981417, 121.57225],
};

/** 路線圖上標「離你最近的站」的距離上限；再遠就當作不在校園的站附近，不標 */
export const MARK_METERS = 300;

/** 離最近站牌多遠以內才算「在這一站」 */
export const NEAR_METERS = 150;

/** 在這些站的人通常要下山，預設打開返程；行政大樓與其他所有情況都打開去程 */
const DOWN_STOPS = new Set(["藝文中心", "自強十舍", "山居學習中心", "研創中心", "六期運動場"]);

function meters([lat1, lon1]: [number, number], [lat2, lon2]: [number, number]) {
  const rad = Math.PI / 180;
  const x = (lon2 - lon1) * rad * Math.cos(((lat1 + lat2) / 2) * rad);
  const y = (lat2 - lat1) * rad;
  return Math.hypot(x, y) * 6371000;
}

/** 最近的站，超過 max（預設 NEAR_METERS，自動選方向用）就回傳 null */
export function nearestStop(pos: [number, number], max = NEAR_METERS): string | null {
  let best: string | null = null;
  let bestD = Infinity;
  for (const [name, c] of Object.entries(STOP_COORDS)) {
    const d = meters(pos, c);
    if (d < bestD) [best, bestD] = [name, d];
  }
  return bestD <= max ? best : null;
}

export function dirForStop(stop: string | null): Dir {
  return stop && DOWN_STOPS.has(stop) ? "down" : "up";
}

/** 開頁時取一次位置（最多等 5 秒）。拒絕、不支援、逾時都回傳 null */
export function locateOnce(): Promise<[number, number] | null> {
  return new Promise((resolve) => {
    if (!("geolocation" in navigator)) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (p) => resolve([p.coords.latitude, p.coords.longitude]),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 60000 },
    );
  });
}

// ── 使用者的選擇（存在這台裝置的 localStorage，不上傳） ──
// on：同意用定位，打開首頁時查一次；off：不用定位；null：還沒問過
export type GeoPref = "on" | "off" | null;
const GEO_KEY = "sbp.geo";
const SEEN_KEY = "sbp.onboarded";

const read = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* 無痕模式等不能寫入時就只在這次有效 */
  }
};

export const getGeoPref = (): GeoPref => {
  const v = read(GEO_KEY);
  return v === "on" || v === "off" ? v : null;
};
export const setGeoPref = (v: "on" | "off") => write(GEO_KEY, v);
export const hasSeenOnboarding = () => read(SEEN_KEY) === "1";
export const markOnboardingSeen = () => write(SEEN_KEY, "1");
