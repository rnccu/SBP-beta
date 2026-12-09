// 路線圖上的車：一台車＝一個持續存在的元素。
//   位置：transform translateY，平滑移動（MOVE），先等外型漸變完（MORPH）才出發
//   外型：發光點與公車圖示兩層疊在一起，以 opacity 交叉漸變，不換元素
//   綠色路段：跟在車後面長出，用同一個時間與曲線，所以永遠和車頭對齊
// 即時資料沒有車號：前後兩次資料用「同路線、同方向、往前最近」配成同一台車（matchSpots）。
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import busIcon from "@/assets/bus/bus.svg";
import stateAtStation from "@/assets/bus/state-at-station.svg";
import { cn } from "@/lib/utils";
import { EASE, FADE, MORPH, MOVE, REDUCED_FADE, TRAVEL, prefersReducedMotion, useSnap } from "./motion";

// ── 發光點：素材的圓心在 (39.02, 39.02)，不在畫布正中間。對位只在這裡算一次 ──
const GLOW_SIZE = 66.731;
const GLOW_CENTER = 39.0207;
const GLOW_BOX = 20; // 實際的綠色圓直徑

/** 以自己的中心點為準的發光點，外圈脈動 */
export function StopGlow() {
  const off = GLOW_BOX / 2 - GLOW_CENTER;
  return (
    <span className="relative block" style={{ width: GLOW_BOX, height: GLOW_BOX }}>
      <span className="absolute inset-0 rounded-full bg-primary/50 motion-safe:animate-ping" />
      <img src={stateAtStation} alt="" width={GLOW_SIZE} height={GLOW_SIZE} className="absolute max-w-none" style={{ left: off, top: off }} />
    </span>
  );
}

export function BusPill() {
  return (
    <span className="grid place-items-center rounded-full border border-white bg-surface px-1.5 py-1 shadow-bus-tag">
      <img src={busIcon} alt="" width={12.5} height={12.5} />
    </span>
  );
}

// ── 配對 ──

/** 一個位置上的車：停在第 at 站，或剛離開第 at 站；同位置多台合併計數 */
export type Spot = { at: number; onStop: boolean; count: number };
/** moved：這次資料相對上次往前走了（要畫剛走過的綠色路段） */
export type Tracked = Spot & { id: number; entering?: boolean; leaving?: boolean; moved?: boolean };

/** 沿路線的進度：停在第 i 站 = 2i，離開第 i 站 = 2i+1 */
const progress = (s: Spot) => s.at * 2 + (s.onStop ? 0 : 1);
/** 兩次資料之間最多前進兩站，超過就當成不同的車 */
const MAX_STEP = 4;

export function matchSpots(prev: Tracked[], next: Spot[], newId: () => number): { cur: Tracked[]; gone: Tracked[] } {
  const pool = prev.filter((p) => !p.leaving);
  const cur: Tracked[] = [];
  // 從最前面的車開始配，每台配「在它後面、最靠近它」的舊位置
  for (const s of [...next].sort((a, b) => progress(b) - progress(a))) {
    let best = -1;
    pool.forEach((p, k) => {
      const d = progress(s) - progress(p);
      if (d >= 0 && d <= MAX_STEP && (best < 0 || progress(p) > progress(pool[best]))) best = k;
    });
    if (best >= 0) {
      cur.push({ ...s, id: pool[best].id, moved: progress(s) > progress(pool[best]) });
      pool.splice(best, 1);
    } else cur.push({ ...s, id: newId(), entering: true });
  }
  return { cur, gone: pool };
}

/** 依每次的資料回傳帶固定 id 的車；配不到的舊車留一下做淡出 */
export function useTracked(spots: Spot[]): Tracked[] {
  const seq = useRef(0);
  const prev = useRef<Tracked[]>([]);
  const sig = spots.map((s) => `${s.at}${s.onStop ? "s" : "m"}${s.count}`).sort().join(",");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const res = useMemo(() => matchSpots(prev.current, spots, () => ++seq.current), [sig]);
  const [leaving, setLeaving] = useState<Tracked[]>([]);
  // 每台離場的車各自計時移除；新資料進來不會取消還沒到期的移除（之前會，車就卡在淡出後的狀態）
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useLayoutEffect(() => {
    prev.current = res.cur;
    if (!res.gone.length) return;
    const ids = new Set(res.gone.map((g) => g.id));
    setLeaving((l) => [...l, ...res.gone.map((g) => ({ ...g, entering: false, leaving: true }))]);
    const t = setTimeout(() => {
      timers.current.delete(t);
      setLeaving((l) => l.filter((g) => !ids.has(g.id)));
    }, FADE);
    timers.current.add(t);
  }, [res]);
  useEffect(() => {
    const all = timers.current;
    return () => all.forEach(clearTimeout);
  }, []);
  return [...res.cur.map((c) => (prev.current.some((p) => p.id === c.id) ? { ...c, entering: false } : c)), ...leaving];
}

// ── 車 ──

type MarkerProps = { y: number; onStop: boolean; count: number; entering?: boolean; leaving?: boolean };

export function BusMarker({ y, onStop, count, entering, leaving }: MarkerProps) {
  const reduced = prefersReducedMotion();
  const snap = useSnap();
  const still = reduced || snap;
  const last = useRef(y);
  // 位置改變的這段時間都是「在路上」：顯示公車圖示，真的滑到了（transitionend）才變回發光點。
  // 計時器只是保底（例如位移被中途打斷、事件沒觸發），比動效本身長一些
  const [travel, setTravel] = useState(false);
  useLayoutEffect(() => {
    if (last.current === y) return;
    last.current = y;
    if (still) return setTravel(false);
    setTravel(true);
    const t = setTimeout(() => setTravel(false), TRAVEL + 400);
    return () => clearTimeout(t);
  }, [y, still]);
  useLayoutEffect(() => {
    if (snap) setTravel(false);
  }, [snap]);
  const glow = onStop && !travel;
  const fade = snap ? "none" : `opacity ${reduced ? REDUCED_FADE : MORPH}ms ${EASE}`;

  return (
    <span
      className={cn(
        "absolute left-1/2 top-0 z-[3]",
        entering && "animate-[bus-in_300ms_ease-out_both]",
        leaving && "animate-[bus-out_300ms_ease-in_forwards]",
      )}
      style={{ transform: `translateY(${y}px)`, transition: still ? "none" : `transform ${MOVE}ms ${EASE} ${MORPH}ms` }}
      onTransitionEnd={(e) => e.target === e.currentTarget && e.propertyName === "transform" && setTravel(false)}
    >
      <span className="absolute grid -translate-x-1/2 -translate-y-1/2 place-items-center [&>*]:col-start-1 [&>*]:row-start-1">
        <span style={{ opacity: glow ? 1 : 0, transition: fade }}>
          <StopGlow />
        </span>
        <span style={{ opacity: glow ? 0 : 1, transition: fade }}>
          <BusPill />
        </span>
        {count > 1 && <Count n={count} />}
      </span>
    </span>
  );
}

/**
 * 跟在車後的綠色路段。top 是出發站中心，length 是車目前離出發站多遠。
 * 長度變化與車的移動用同一組時間，所以路段的尾端永遠接在車上。
 * 抵達後（fading）淡出。
 */
export function TrailLeg({ top, length, fading }: { top: number; length: number; fading: boolean }) {
  const snap = useSnap();
  const reduced = prefersReducedMotion() || snap;
  // 剛出現時長度從 0 開始長
  const [grown, setGrown] = useState(reduced);
  useEffect(() => {
    if (grown) return;
    const id = requestAnimationFrame(() => setGrown(true));
    return () => cancelAnimationFrame(id);
  }, [grown]);
  return (
    <span
      className="absolute left-1/2 z-[1] w-1 -translate-x-1/2 rounded-full bg-gradient-to-b from-primary-light to-primary shadow-rail"
      style={{
        top,
        height: grown ? length : 0,
        opacity: fading ? 0 : 1,
        transition: reduced
          ? `opacity ${REDUCED_FADE}ms`
          : `height ${MOVE}ms ${EASE} ${MORPH}ms, opacity ${FADE}ms ${EASE} ${fading ? TRAVEL : 0}ms`,
      }}
    />
  );
}

export function Count({ n }: { n: number }) {
  return (
    <span className="absolute -right-2.5 -top-2 z-[4] grid min-w-4 place-items-center rounded-full bg-text-primary px-1 text-[10px] font-bold leading-4 text-white tnum">
      {n}
    </span>
  );
}
