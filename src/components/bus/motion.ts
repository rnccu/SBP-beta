// 動效參數：全站只在這裡定義。路線圖、介紹頁的劇本播放器都從這裡取時間。
//
// 一台車的每次位置改變都是同一套節奏：
//   0 → MORPH：在原地從發光點變成公車圖示（若原本就是公車圖示則不變）
//   MORPH → MORPH+MOVE：沿軌道移到新位置，綠色路段同步長出
//   抵達後：若新狀態是「停靠」，在原地變回發光點（MORPH）
export const MORPH = 200;
export const MOVE = 600;
/** 一次位置改變的總長度（不含抵達後的漸變） */
export const TRAVEL = MORPH + MOVE;
// 起步、停車都放慢（ease-in-out）：路段只有半列（26px），起步太快會在單一影格跳很大一步
export const EASE = "cubic-bezier(.4, 0, .2, 1)";
/** 車出現或消失（前後資料配不起來時） */
export const FADE = 300;
/** 減少動態效果時，狀態改變只淡入淡出 */
export const REDUCED_FADE = 150;

export const prefersReducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
