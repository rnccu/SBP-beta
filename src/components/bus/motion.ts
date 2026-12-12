// 動效參數：全站只在這裡定義。
//
// 原則：畫面上會動的東西都對應一件真的發生的事，而且看得出從哪來、往哪去。
//   車離站、進站（事件）   → MOVE：馬上動，約 0.7 秒到位
//   車在兩站之間前進（GPS）→ GLIDE：慢慢滑向新位置，滑到下一筆 GPS 來，不會走走停停
//   唯一的循環動畫是停靠中的脈動（PULSE）
//
// 位移用臨界阻尼彈簧：只記「現在的位置、速度」和「目標」，新資料隨時可以換目標，
// 從當下的位置與速度接著走，不會跳、不會重播，也不會衝過頭再彈回來。

/** 彈簧的快慢（每秒）；約 4.7 ÷ 數值 = 走完 95% 的秒數 */
export const MOVE = 7;
/** 車身後的線收進車裡：比車慢一點，看得出是被車帶走的 */
export const TRAIL = 4.5;
/** 車機約 20 秒回報一次位置，用約 12 秒滑過去：先快後慢，一直有在動 */
export const GLIDE = 0.4;
/** 車出現；訊號中斷時淡出 */
export const PRESENCE = 12;
/** 從終點開出去：慢一點，看得到它往外開 */
export const DEPART = 5;

/** 從收到「到站」資料到車看起來停好（ms）；介紹頁的劇本用 */
export const TRAVEL = 700;
/** 車離開後元素留多久才移除（ms） */
export const EXIT_MS = 700;
/** 狀態色、標籤換字 */
export const FADE = 300;
/** 換方向時兩張圖滑動；和方向切換器的選取塊同一個時間與曲線 */
export const SLIDE = 380;
export const SLIDE_EASE = "cubic-bezier(.32,.72,0,1)";
/** 停靠中的脈動週期 */
export const PULSE = 2400;

/**
 * 各站標示換狀態的先後（ms）：從車的位置往前傳。離站時先換下一站，再換更前面的站；
 * 「停靠中」等車真的滑進站才亮。旁白文字不延遲。
 */
export const MARK_DELAY = { stop: 240, arriving: 80, soon: 160 } as const;

export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

export type Spring = { x: number; v: number };
/** 臨界阻尼彈簧走 dt 秒後的狀態（解析解：dt 再大也穩定，從背景回來時直接落在目標） */
export function step({ x, v }: Spring, target: number, w: number, dt: number): Spring {
  const d = x - target;
  const c = v + w * d;
  const e = Math.exp(-w * dt);
  return { x: target + (d + c * dt) * e, v: (v - w * c * dt) * e };
}
/** 兩格之間的秒數：偶爾掉格時放慢，不會一格跳一大段；隔了半秒以上（從背景回來）才照實算，直接到位 */
export const frameTime = (ms: number) => (ms > 500 ? ms : Math.min(Math.max(ms, 0), 34)) / 1000;
export const atRest = (s: Spring, target: number, eps: number) => Math.abs(s.x - target) < eps && Math.abs(s.v) < eps * 4;

/**
 * 全站唯一的動畫時鐘：一個 requestAnimationFrame 迴圈，需要時才跑。
 * 回呼回傳 false 就退訂。頁面在背景時瀏覽器不給影格，回到前景的第一格直接畫出最新狀態。
 */
type FrameFn = (now: number) => boolean;
const subs = new Set<FrameFn>();
let raf = 0;
function loop(now: number) {
  for (const f of subs) if (!f(now)) subs.delete(f);
  raf = subs.size ? requestAnimationFrame(loop) : 0;
}
export function onFrame(f: FrameFn) {
  subs.add(f);
  if (!raf) raf = requestAnimationFrame(loop);
  return () => void subs.delete(f);
}
/** 脈動的週期與相位：用負的 animation-delay 接上全站時間，讓所有車對齊同一拍。週期只在這裡給，styles.css 不寫 */
export const loopTiming = (period: number) => ({ animationDuration: `${period}ms`, animationDelay: `${-(performance.now() % period)}ms` });

export const prefersReducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
