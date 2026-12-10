// 路線圖上的車：一台車＝一組持續存在的元素（綠線、綠點、台數），由全站同一個時鐘驅動。
//   車的位置是進度 q：停在第 i 站 = 2i，在第 i 站與下一站之間 = 2i+1。
//   畫面完全由 q 決定（railGeometry）：
//     離站（2i → 2i+1）：綠點縮成線尾的小圓頭，綠線從出發站長到兩站中間
//     行駛中（2i+1）：綠線停在中間，線上的光澤往前滑（無縫循環）
//     到站（2i+1 → 2i+2）：線頭接上下一站，線尾帶著小圓頭收進下一站，綠點再長大
//   倒退就是 q 往回走，同一個函式反向畫出來；資料在動畫中途更新時，從當下的 q 接著走。
//   出現、消失：整組從 0 長出／收回 0（a：0–1）。
// 即時資料沒有車號：前後兩次資料用「同路線、同方向、往前最近」配成同一台車（matchSpots）。
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { ARRIVE, DEPART, FADE, FLOW, MAX_TRAVEL, PULSE, clamp01, ease, onFrame, prefersReducedMotion, syncDelay } from "./motion";

// ── 停靠中綠點：純 CSS，以圓心對稱；脈動是一圈細環，全站同一拍 ──
export const GLOW = 16; // 綠點直徑，蓋滿 14px 的站點

export function StopGlow({ className }: { className?: string }) {
  const [delay] = useState(() => syncDelay(PULSE));
  return (
    <span className={cn("relative block", className)} style={{ width: GLOW, height: GLOW }}>
      <span className="stop-ring absolute inset-0 rounded-full" style={{ animationDelay: delay }} />
      <span className="stop-core absolute inset-0 rounded-full" />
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

/** 停靠 = 2i，行駛中 = 2i+1 */
export const progressOf = (s: { at: number; onStop: boolean }) => s.at * 2 + (s.onStop ? 0 : 1);

export type Geometry = { tail: number; head: number; scale: number; flow: number };

/**
 * 進度 q → 畫面。ys：各站中心的 y；half：行駛中綠線停的位置（離出發站多遠）。
 * flow：線上光澤的透明度，只在停在「行駛中」附近時出現，進出都是連續的。
 */
export function railGeometry(q: number, ys: number[], half: number): Geometry {
  const last = ys.length - 1;
  const i = Math.min(Math.max(Math.floor(q / 2), 0), last);
  const u = Math.min(Math.max(q - 2 * i, 0), i < last ? 2 : 0);
  const yi = ys[i];
  const flow = clamp01(1 - Math.abs(u - 1) / 0.25);
  if (u <= 1) {
    const e = ease(u);
    return { tail: yi, head: yi + half * e, scale: 1 - 0.45 * e, flow };
  }
  const t = u - 1;
  const yn = ys[i + 1];
  const h = ease(clamp01(t / 0.55));
  const tl = ease(clamp01((t - 0.3) / 0.7));
  return {
    tail: yi + (yn - yi) * tl,
    head: yi + half + (yn - yi - half) * h,
    scale: 0.55 + 0.45 * ease(clamp01((t - 0.75) / 0.25)),
    flow,
  };
}

/** q0 → q1 要花多久：離站段每單位 DEPART、到站段每單位 ARRIVE，總長超過 MAX_TRAVEL 就等比例加快 */
export function plan(q0: number, q1: number) {
  const dir = Math.sign(q1 - q0);
  const pieces: { a: number; b: number; ms: number }[] = [];
  let q = q0;
  while (dir && (q1 - q) * dir > 1e-6) {
    const edge = dir > 0 ? Math.floor(q) + 1 : Math.ceil(q) - 1;
    const b = dir > 0 ? Math.min(edge, q1) : Math.max(edge, q1);
    // 這一小段屬於哪個單位：floor(min(q,b)) 是偶數 → 離站段
    const unit = Math.floor(Math.min(q, b) + 1e-9) % 2 === 0 ? DEPART : ARRIVE;
    pieces.push({ a: q, b, ms: Math.abs(b - q) * unit });
    q = b;
  }
  const total = pieces.reduce((s, p) => s + p.ms, 0);
  const k = total > MAX_TRAVEL ? MAX_TRAVEL / total : 1;
  pieces.forEach((p) => (p.ms *= k));
  return { pieces, total: total * k };
}
/** 沒有任何路段（原地不動，例如車剛出現、只是淡入淡出）時停在 rest；之前這裡回傳 0，車一出現就被畫到第一站 */
export function qAt(pieces: { a: number; b: number; ms: number }[], t: number, rest: number) {
  for (const p of pieces) {
    if (t <= p.ms) return p.a + (p.b - p.a) * (p.ms ? t / p.ms : 1);
    t -= p.ms;
  }
  return pieces.length ? pieces[pieces.length - 1].b : rest;
}

type CarProps = { ys: number[]; half: number; q: number; count: number; present: boolean; entering?: boolean };

/** 一台車：綠線＋綠點＋台數。React 只在資料改變時更新目標，每一格由時鐘直接寫 style */
export function RailCar({ ys, half, q, count, present, entering }: CarProps) {
  const line = useRef<HTMLSpanElement>(null);
  const sheen = useRef<HTMLSpanElement>(null);
  const dot = useRef<HTMLSpanElement>(null);
  const badge = useRef<HTMLSpanElement>(null);
  const cur = useRef({ q, a: entering ? 0 : 1 });
  const geo = useRef({ ys, half });
  geo.current = { ys, half };
  const [delay] = useState(() => syncDelay(FLOW));

  const paint = () => {
    const { q: cq, a } = cur.current;
    const g = railGeometry(cq, geo.current.ys, geo.current.half);
    const len = Math.max(0, (g.head - g.tail) * a);
    if (line.current) {
      line.current.style.transform = `translate(-50%, ${g.tail}px)`;
      line.current.style.height = `${len}px`;
      line.current.style.opacity = len < 0.5 ? "0" : "1";
    }
    if (sheen.current) sheen.current.style.opacity = String(g.flow);
    if (dot.current) dot.current.style.transform = `translate(-50%, -50%) translateY(${g.tail}px) scale(${g.scale * a})`;
    // 台數不跟著縮放（縮小時字會看不清楚），只跟著位置走、跟著出現消失淡入淡出
    if (badge.current) {
      badge.current.style.transform = `translateY(${g.tail}px)`;
      badge.current.style.opacity = String(a);
    }
  };

  useLayoutEffect(() => {
    const a1 = present ? 1 : 0;
    const from = { ...cur.current };
    if (prefersReducedMotion()) {
      cur.current = { q, a: a1 };
      paint();
      return;
    }
    const { pieces, total } = plan(from.q, q);
    const aMs = from.a === a1 ? 0 : FADE;
    const t0 = performance.now();
    paint();
    return onFrame((now) => {
      const t = now - t0;
      cur.current = {
        q: qAt(pieces, t, q),
        a: aMs ? from.a + (a1 - from.a) * ease(clamp01(t / aMs)) : a1,
      };
      paint();
      return t < Math.max(total, aMs);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, present]);
  // 站點位置改變（例如寬度改變）時重畫一次
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(paint, [ys.join(","), half]);

  return (
    <>
      <span ref={line} className="absolute left-1/2 top-0 z-[1] w-1 overflow-hidden rounded-full bg-primary shadow-[0_0_6px_var(--color-primary)]" style={{ height: 0 }}>
        <span ref={sheen} className="rail-flow absolute inset-x-0 -top-5 bottom-0" style={{ animationDelay: delay }} />
      </span>
      <span ref={dot} className="absolute left-1/2 top-0 z-[2] block">
        <StopGlow />
      </span>
      {count > 1 && (
        <span ref={badge} className="absolute left-1/2 top-0 z-[3] block size-0">
          <Count n={count} />
        </span>
      )}
    </>
  );
}

export function Count({ n }: { n: number }) {
  return (
    <span className="absolute -top-4 left-1 z-[4] grid min-w-4 place-items-center rounded-full bg-text-primary px-1 text-[10px] font-bold leading-4 text-white tnum">
      {n}
    </span>
  );
}
