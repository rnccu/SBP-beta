import { useEffect, useState } from "react";

// 動效參數：全站只在這裡定義。路線圖、介紹頁的劇本播放器都從這裡取時間。
//
// 路線圖上一台車的位置是一個進度 q（停在第 i 站 = 2i，在第 i 站和下一站之間 = 2i+1）。
// 新資料進來時 q 從目前的值（不管動畫是否播完）平滑走到新值；畫面由 q 唯一決定（railGeometry），
// 所以倒退就是同一條路反向播放，中途換目標也不會跳。
/** 離站：停靠 → 行駛中（綠點縮小、綠線長到兩站中間） */
export const DEPART = 600;
/** 到站：行駛中 → 停靠（線頭接上下一站、線尾收進去、綠點長大） */
export const ARRIVE = 800;
/** 一次資料更新的動畫最長多久（跳很多站時等比例加快）；遠小於 10 秒的資料間隔 */
export const MAX_TRAVEL = 1400;
/** 從收到「到站」資料到綠點完全長好 */
export const TRAVEL = ARRIVE;
/** 換方向、狀態色的轉場 */
export const MOVE = 600;
/** 停靠中綠點的脈動週期、行駛中綠線光澤的週期 */
export const PULSE = 2400;
export const FLOW = 800;
export const EASE = "cubic-bezier(.4, 0, .2, 1)";
/** JS 端的 ease-in-out（三次），和 EASE 同一個手感 */
export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
/** 車出現或消失（前後資料配不起來時） */
export const FADE = 300;
/** 減少動態效果時，狀態改變只淡入淡出 */
export const REDUCED_FADE = 150;

/**
 * 全站唯一的動畫時鐘：一個 requestAnimationFrame 迴圈，需要時才跑。
 * 回呼回傳 false 就退訂。頁面在背景時瀏覽器不給影格，回到前景的第一格時間已經超過動畫長度，
 * 直接畫出最新狀態，不補播背景期間的動畫。
 */
type FrameFn = (now: number) => boolean;
const subs = new Set<FrameFn>();
let raf = 0;
function loop(now: number) {
  for (const f of [...subs]) if (!f(now)) subs.delete(f);
  raf = subs.size ? requestAnimationFrame(loop) : 0;
}
export function onFrame(f: FrameFn) {
  subs.add(f);
  if (!raf) raf = requestAnimationFrame(loop);
  return () => void subs.delete(f);
}
/** 讓循環的 CSS 動畫（脈動、光澤）全站對齊同一拍：用負的 animation-delay 接上全站時間 */
export const syncDelay = (period: number) => `${-(performance.now() % period)}ms`;

export const prefersReducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * 頁面不在畫面上（切到別的 App、鎖屏、背景分頁）時瀏覽器不畫影格，CSS 動畫會停，但 JS 計時器還在跑。
 * 這段期間以及回到畫面的第一個影格，所有動效改成「直接到位」：不補播舊動畫，也不會讓外型和位置脫節。
 */
export function useSnap(): boolean {
  const [snap, setSnap] = useState(() => typeof document !== "undefined" && document.hidden);
  useEffect(() => {
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      setSnap(true);
      if (!document.hidden) raf = requestAnimationFrame(() => (raf = requestAnimationFrame(() => setSnap(false))));
    };
    document.addEventListener("visibilitychange", on);
    return () => {
      document.removeEventListener("visibilitychange", on);
      cancelAnimationFrame(raf);
    };
  }, []);
  return snap;
}
