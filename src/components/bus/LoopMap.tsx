// 環線路線圖：一條路線畫成一圈，去程、返程同時看得到，車折返時不會從畫面上消失。
//   side（側邊環線＋清單）：左邊是環線，右邊每站一列，和 Figma stationListWithProgress 同一種列
//   clip（水平迴紋針）：環線橫放，下方每台車一列
// 站點、綠點、膠囊、分隔線都是既有元件，這裡只新增環線本身（計算在 loop.ts）。
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import busIcon from "@/assets/bus/bus.svg";
import type { Route } from "@/data";
import { cn } from "@/lib/utils";
import { ArrivalSlot, type Arrival } from "./ArrivalStatus";
import { StopGlow, useCars, useMotion } from "./BusMarker";
import { clipLoop, loopSpots, loopTarget, rowMarks, rowsOf, sideLoop, type Loop } from "./loop";
import { FADE, GLIDE, MARK_DELAY, MOVE, PRESENCE, TRAIL, clamp01 } from "./motion";
import { MARK_TEXT, dirLabel, marksOf, type Mark } from "./realtime";
import { ARRIVAL, ROW, StopDot, type Departure } from "./StationListWithProgress";
import { progressOf, type Car } from "./track";
import type { RouteVehicles } from "./vehicles";

export type LoopView = "side" | "clip";

type Props = {
  r: Route;
  v: RouteVehicles;
  /** 有沒有即時資料（沒有時車的消失不能說是開走） */
  known: boolean;
  departure: Departure;
  /** 行政大樓的排隊位置；沒有營運時不給 */
  queue?: string;
  view: LoopView;
};

const CAR = 24; // 車的直徑
const DOT = 20; // 站點直徑（Figma StationRow 的 Stop dot）
const DOT_SM = 14; // 站點直徑（Figma StationDot），站距窄的時候用

export function LoopMap({ view, ...p }: Props) {
  const spots = loopSpots(p.r, p.v);
  const N = p.r.stops.length + p.r.down.length - 2;
  const cars = useCars(spots, N, p.known);
  const marks = marksOf(N + 1, spots);
  return view === "side" ? <SideLoop {...p} cars={cars} marks={marks} /> : <ClipLoop {...p} cars={cars} marks={marks} />;
}

type ViewProps = Omit<Props, "view" | "known" | "v"> & { cars: Car[]; marks: (Mark | undefined)[] };

/** 車往哪個方向開：離開第 node 站之後（折返站以後都是往行政大樓） */
const heading = (r: Route, node: number) => dirLabel(r, node < r.stops.length - 1 ? "up" : "down");

// ── 側邊環線＋清單 ──

const STEP = 64; // 相鄰兩列的距離：列高 58 照 Figma，列間縮到 6，九站的 2 路才能一個畫面看完
const PAD = { x: 16, top: 20, bottom: 16 };
const RAIL = { left: 22, right: 84, corner: 22 };
const NAME_X = 106;

function SideLoop({ r, departure, queue, cars, marks }: ViewProps) {
  const T = r.stops.length - 1;
  const ys = r.stops.map((_, i) => PAD.top + ROW / 2 + i * STEP);
  const loop = sideLoop(r, ys, RAIL.left, RAIL.right, RAIL.corner);
  const rows = rowMarks(r, marks);
  const dep = `${departure.big}${departure.small ?? ""}`;
  return (
    <div className="relative" style={{ padding: `${PAD.top}px ${PAD.x}px ${PAD.bottom}px ${NAME_X}px` }}>
      <Track loop={loop} T={T} marks={marks} cars={cars} dot={DOT} gap={18} />
      <DirHint y={ys[1] + STEP / 2} />
      <ol role="list" aria-label="停靠站與即時位置">
        {r.stops.map((name, i) => {
          const at = rows[i];
          // 行政大樓平常寫排隊位置；返程的車占用膠囊時，發車時間改寫在站名下方
          const first = at && at.node > 0 ? dep : queue && `排${queue}`;
          const sub = i === 0 ? first : at && (at.node === T && at.mark === "stop" ? "折返往行政大樓" : heading(r, at.node - 1));
          return (
            <li key={name} className="relative" style={{ height: i < T ? STEP : ROW }}>
              <Row
                name={name}
                sub={sub}
                note={i === T ? "（折返站）" : undefined}
                delay={at ? MARK_DELAY[at.mark] : 0}
                value={at ? arrivalOf(at.mark) : i === 0 ? { tone: "idle", ...departure } : null}
              />
              {i < T && <div aria-hidden="true" className="numo-divider absolute inset-x-0" style={{ top: ROW + 2 }} />}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** 兩條軌道各自的方向，寫在環線裡面 */
function DirHint({ y }: { y: number }) {
  const item = "absolute -translate-x-1/2 -translate-y-1/2 text-center text-xs font-medium leading-[1.25] text-text-secondary";
  return (
    <div aria-hidden="true">
      <span className={item} style={{ left: RAIL.left + 19, top: y }}>
        去<br />↓
      </span>
      <span className={item} style={{ left: RAIL.right - 19, top: y }}>
        ↑<br />返
      </span>
    </div>
  );
}

// ── 水平迴紋針 ──

function ClipLoop({ r, departure, queue, cars, marks }: ViewProps) {
  const [box, width] = useWidth();
  const T = r.stops.length - 1;
  const corner = 24;
  const xL = PAD.x + 12;
  const longest = Math.max(...r.stops.map((s) => s.length));
  // 站名橫排時，兩端的站要離軌道半個站名寬，字才不會壓到線；放不下就直排
  const wide = xL + 12 + longest * 7;
  const vertical = (width - 2 * wide) / T < longest * 14 + 12;
  const x0 = vertical ? xL + corner : wide;
  const step = (width - 2 * x0) / T;
  const dot = vertical ? DOT_SM : DOT;
  const top = PAD.top + 14;
  const bot = top + (vertical ? longest * 15 + 34 : 68);
  const xs = r.stops.map((_, i) => x0 + i * step);
  const rows = rowMarks(r, marks);
  const loop = width > 0 && clipLoop(r, xs, top, bot, xL, width - xL, corner);
  return (
    <div ref={box}>
      <div aria-hidden="true" className="relative" style={{ height: bot + 46 }}>
        {loop && <Track loop={loop} T={T} marks={marks} cars={cars} dot={dot} gap={Math.min(18, step * 0.4)} />}
        {loop &&
          r.stops.map((name, i) => (
            <span
              key={name}
              className={cn(
                "absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-sm leading-none text-text-primary",
                rows[i]?.mark === "stop" || rows[i]?.mark === "arriving" ? "font-bold" : "font-medium",
              )}
              style={{ left: xs[i], top: (top + bot) / 2, writingMode: vertical ? "vertical-rl" : undefined }}
            >
              {name}
            </span>
          ))}
        <p className="absolute inset-x-4 text-center text-xs text-text-secondary" style={{ top: bot + 20 }}>
          上排{dirLabel(r, "up")} →　下排{dirLabel(r, "down")} ←
        </p>
      </div>
      <ol role="list" aria-label="發車時間與即時位置" style={{ padding: `0 ${PAD.x}px ${PAD.bottom - 6}px` }}>
        <li>
          <div aria-hidden="true" className="numo-divider" />
          <Row name={r.stops[0]} sub={queue && `排${queue}`} value={{ tone: "idle", ...departure }} delay={0} />
        </li>
        {cars.map((c) => {
          const stop = (p: number) => r.stops[[...rowsOf(r), 0][p]];
          const end = c.at === r.stops.length + r.down.length - 2;
          const leg = c.at < T ? "去程" : c.onStop && c.at === T ? "折返" : "返程";
          const sub = c.onStop ? (end ? "返程終點" : `${leg}・下一站${stop(c.at + 1)}`) : `${leg}・剛離開${stop(c.at)}`;
          const mark: Mark = c.onStop ? "stop" : "arriving";
          return (
            <li
              key={c.key}
              aria-hidden={!!c.exit}
              className="overflow-clip transition-[height,opacity] [overflow-clip-margin:20px] starting:h-0 starting:opacity-0 motion-reduce:transition-none"
              style={{ height: c.exit ? 0 : ROW + 2, opacity: c.exit ? 0 : 1, transitionDuration: `${FADE}ms` }}
            >
              <div aria-hidden="true" className="numo-divider" />
              <Row name={stop(c.onStop ? c.at : c.at + 1)} sub={sub} value={arrivalOf(mark)} delay={MARK_DELAY[mark]} />
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current!;
    const read = () => setW(el.clientWidth);
    read();
    const o = new ResizeObserver(read);
    o.observe(el);
    return () => o.disconnect();
  }, []);
  return [ref, w] as const;
}

// ── 共用 ──

const arrivalOf = (mark: Mark): Arrival => ({ tone: ARRIVAL[mark], big: MARK_TEXT[mark], sr: "公車", delay: MARK_DELAY[mark] });

/** 一列：站名、站名下的小字、狀態膠囊。小字出現時站名往上讓位，不是跳上去 */
function Row({ name, sub, note, value, delay }: { name: string; sub?: string; note?: string; value: Arrival | null; delay: number }) {
  // 小字收起來的過程中保留最後的內容
  const [last, setLast] = useState(sub);
  if (sub && sub !== last) setLast(sub);
  const move = { transitionDuration: `${FADE}ms`, transitionDelay: `${delay}ms` };
  return (
    <div className="flex items-center justify-between gap-1" style={{ height: ROW }}>
      <span className="relative grid min-w-0 flex-1 leading-[1.5]">
        <span className={cn("truncate text-base font-bold text-text-primary transition-transform motion-reduce:transition-none", sub && "-translate-y-[9px]")} style={move}>
          {name}
        </span>
        {note && <span className="sr-only">{note}</span>}
        <span
          aria-hidden={!sub}
          className={cn("absolute inset-x-0 top-[15px] truncate text-xs leading-[1.5] text-text-secondary transition-opacity tnum motion-reduce:transition-none", !sub && "opacity-0")}
          style={move}
        >
          {sub ?? last}
        </span>
      </span>
      <ArrivalSlot value={value} />
    </div>
  );
}

/** 環線本身：軌道、站點、車 */
function Track({ loop, T, marks, cars, dot, gap }: { loop: Loop; T: number; marks: (Mark | undefined)[]; cars: Car[]; dot: number; gap: number }) {
  const N = loop.nodes.length;
  const seen = new Set<number>();
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <svg className="absolute inset-0 size-full overflow-visible" fill="none" strokeWidth={4}>
        {/* 內凹的軌道：底色線，上緣壓一道暗、下緣留一道亮（同 shadow-dimple 的光源） */}
        <path d={loop.d} className="stroke-white" transform="translate(1 1)" />
        <path d={loop.d} className="stroke-placeholder" transform="translate(-.5 -.5)" />
        <path d={loop.d} className="stroke-track" />
      </svg>
      {cars.map((c) => {
        // 同一位置有好幾台時，只由其中一台標數量
        const p = progressOf(c) % N;
        const n = c.exit || seen.has(p) ? 0 : cars.filter((o) => !o.exit && progressOf(o) % N === p).length;
        if (!c.exit) seen.add(p);
        return <LoopCar key={c.key} car={c} loop={loop} T={T} gap={gap} badge={n} />;
      })}
      {loop.nodes.map(([x, y], k) => {
        // 起站和返程終點是同一個點
        const mark = k === 0 && marks[N] !== undefined && marks[0] !== "stop" ? marks[N] : marks[k];
        return <StopDot key={k} mark={mark} className="absolute z-[1]" style={{ left: x - DOT / 2, top: y - DOT / 2, scale: dot / DOT }} />;
      })}
    </div>
  );
}

/**
 * 環線上的一台車：和直線軸同一顆綠點，放大到能放公車圖示。
 * 身後的綠 1 線連回剛離開的站（從哪來），前方的綠 2 線畫到這個方向的終點（往哪去）；到折返站時，前方的線接著往返程長出去。
 */
function LoopCar({ car, loop, T, gap, badge }: { car: Car; loop: Loop; T: number; gap: number; badge: number }) {
  const ahead = useRef<SVGPathElement>(null);
  const trail = useRef<SVGPathElement>(null);
  const body = useRef<HTMLSpanElement>(null);
  const dot = useRef<HTMLSpanElement>(null);
  const ring = useRef<HTMLSpanElement>(null);
  const to = loopTarget(car, loop, T, gap);
  const { total } = loop;

  useMotion({
    origin: { ...to, a: car.enter ? 0 : 1, goal: car.enter ? to.head : to.goal },
    to,
    leg: `${car.at}${car.onStop}${car.exit ?? ""}`,
    speed: (k, moved) => (k === "head" ? (moved || car.onStop ? MOVE : GLIDE) : k === "tail" ? TRAIL : k === "goal" ? TRAIL : PRESENCE),
    // 回到行政大樓後接著跑下一趟：同一個點，長度從一整圈接回 0，不要倒退繞回去
    settle: (v) => (v.head - to.head > total / 2 ? { ...v, head: v.head - total, tail: v.tail - total, goal: v.goal - total } : v),
    paint: ({ head, tail, goal, a: presence }) => {
      const a = clamp01(presence);
      const seg = (el: SVGPathElement | null, from: number, end: number) => {
        if (!el) return;
        const len = end - from;
        el.style.strokeDasharray = `${Math.max(0, len)} ${total * 2}`;
        el.style.strokeDashoffset = String(-from);
        el.style.opacity = len < 0.5 ? "0" : String(a);
      };
      seg(ahead.current, head, goal);
      seg(trail.current, Math.min(tail, head), head);
      const [x, y] = loop.at(head);
      const dock = clamp01(1 - Math.min(...loop.stops.map((s) => Math.abs(head - s))) / 12);
      if (body.current) body.current.style.transform = `translate(${x}px, ${y}px)`;
      if (dot.current) dot.current.style.transform = `translate(-50%, -50%) scale(${(0.85 + 0.15 * dock) * a})`;
      if (ring.current) ring.current.style.opacity = String(dock);
    },
  });

  // 台數歸零時數字還在，淡出的過程不會變成空白
  const lastBadge = useRef(badge);
  if (badge > 1) lastBadge.current = badge;
  let count: ReactNode = null;
  if (lastBadge.current > 1)
    count = (
      <span
        className={cn("absolute -top-5 left-2 grid min-w-4 place-items-center rounded-full bg-text-primary px-1 text-[10px] font-bold leading-4 text-white transition-opacity duration-300 tnum", badge < 2 && "opacity-0")}
      >
        {lastBadge.current}
      </span>
    );

  return (
    <>
      <svg className="absolute inset-0 size-full overflow-visible" fill="none" strokeWidth={4}>
        <path ref={ahead} d={loop.d} className="stroke-primary-light" />
        <path ref={trail} d={loop.d} className="stroke-primary" />
      </svg>
      <span ref={body} className="absolute left-0 top-0 z-[2] block size-0">
        <span ref={dot} className="absolute block">
          <StopGlow ring={ring} size={CAR}>
            <img src={busIcon} alt="" width={12.5} height={12.5} />
          </StopGlow>
        </span>
        {count}
      </span>
    </>
  );
}
