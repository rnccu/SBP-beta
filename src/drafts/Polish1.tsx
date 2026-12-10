// 草稿頁（?draft=polish-1）：修正建議第一輪 B 項的方案，給 Sami 批准用。不是正式頁面，批准後實作時刪掉。
import { useEffect, useState, type ReactNode } from "react";
import { LocateFixed, MapPin } from "lucide-react";
import { RouteBadge } from "@/components/bus/RouteBadge";
import stateAtStation from "@/assets/bus/state-at-station.svg";
import { INFO } from "@/data";
import { fmt, timesOf, toMins } from "@/logic";
import { cn } from "@/lib/utils";

const P = new URLSearchParams(location.search);
// 截圖用：?now=10:15 固定「現在」；?f=0.4 把動效示範停在某個進度
const NOW = toMins(P.get("now") ?? "10:15");
const FREEZE = P.has("f") ? Number(P.get("f")) : null;

// ── 提案的綠色色階：每一階只有一種用途 ──
const G = { g1: "#59CC95", g2: "#81EDB9", g3: "#D4F9E7" };

function Card({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("numo-card grid gap-4 px-5 py-5", className)}>
      <h2 className="text-title3 text-text-primary">{title}</h2>
      {children}
    </section>
  );
}
const Label = ({ children }: { children: ReactNode }) => <span className="text-xs font-bold text-text-secondary">{children}</span>;

// ─────────────────────────── 1. 停靠中綠點 ───────────────────────────
const ROW = 52;

/** 現況：Figma 匯出的 SVG（多層濾鏡、陰影偏右下）＋ Tailwind 內建 ping */
function GlowNow() {
  return (
    <span className="relative block size-5">
      <span className="absolute inset-0 rounded-full bg-primary/50 motion-safe:animate-ping" />
      <img src={stateAtStation} alt="" width={66.731} height={66.731} className="absolute max-w-none" style={{ left: 10 - 39.0207, top: 10 - 39.0207 }} />
    </span>
  );
}

/** 方案：純 CSS 畫，中心對稱；脈動是一圈細環，2.4 秒一次、全站同一個節拍 */
function GlowNew({ scale = 1 }: { scale?: number }) {
  return (
    <span className="relative block size-4" style={{ transform: `scale(${scale})` }}>
      <span className="p1-ring absolute inset-0 rounded-full" />
      <span
        className="absolute inset-0 rounded-full"
        style={{
          background: G.g1,
          boxShadow: `0 0 0 3px ${G.g1}33, 0 0 12px 2px ${G.g1}73, inset 1px 1px 1.5px #ffffff8c, inset -1px -1px 2px #0000001f`,
        }}
      />
    </span>
  );
}

function MiniRail({ n = 3, children, h }: { n?: number; children?: ReactNode; h?: number }) {
  return (
    <span className="relative block w-10" style={{ height: h ?? (n - 1) * ROW + 24 }}>
      <span className="absolute left-1/2 top-3 w-1 -translate-x-1/2 rounded-full bg-surface shadow-dimple" style={{ height: (n - 1) * ROW }} />
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className="absolute left-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-surface shadow-dimple" style={{ top: 12 + i * ROW }} />
      ))}
      {children}
    </span>
  );
}
const At = ({ y, children }: { y: number; children: ReactNode }) => (
  <span className="absolute left-1/2 grid -translate-x-1/2 -translate-y-1/2 place-items-center" style={{ top: 12 + y }}>
    {children}
  </span>
);

function GlowSection() {
  return (
    <Card title="1. 停靠中綠點">
      <div className="grid grid-cols-2 gap-4">
        <div className="grid justify-items-center gap-2">
          <Label>現況</Label>
          <MiniRail n={2}>
            <At y={0}>
              <GlowNow />
            </At>
          </MiniRail>
        </div>
        <div className="grid justify-items-center gap-2">
          <Label>方案</Label>
          <MiniRail n={2}>
            <At y={0}>
              <GlowNew />
            </At>
          </MiniRail>
        </div>
      </div>
      <ul className="grid list-disc gap-1 ps-5 text-sm leading-[1.6] text-text-secondary">
        <li>光暈改成以圓心對稱，不再偏右下；點本身用主色（綠 1），和「進站中」的亮綠分開</li>
        <li>脈動：一圈細環慢慢擴散，2.4 秒一次，所有站同一拍，不再各自亂閃</li>
        <li>出現時從小長大（不透明），不會透出底下白色站點的陰影</li>
      </ul>
    </Card>
  );
}

// ─────────────────────────── 2. 行駛中綠線 ───────────────────────────
// 一段車程（第 i 站 → 第 i+1 站）的狀態都由 head、tail 兩個數決定（0＝出發站中心，1＝下一站中心），
// 加上出發站、抵達站綠點的大小。同一個函式畫每一格，所以任何時刻都是連續的。
type Leg = { head: number; tail: number; from: number; to: number; flow: boolean };
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const clamp = (t: number) => Math.min(1, Math.max(0, t));
const RUN = 0.5; // 行駛中時綠線停在兩站之間的一半

/** p：0 停在出發站 → 0.25 離站完成（行駛中）→ 0.6 仍行駛中 → 1 停在下一站 */
function legAt(p: number): Leg {
  if (p <= 0.25) {
    const t = ease(clamp(p / 0.25));
    return { head: RUN * t, tail: 0, from: 1 - 0.45 * t, to: 0, flow: false };
  }
  if (p <= 0.6) return { head: RUN, tail: 0, from: 0.55, to: 0, flow: true };
  const t = clamp((p - 0.6) / 0.4);
  const h = ease(clamp(t / 0.55));
  const tl = ease(clamp((t - 0.3) / 0.7));
  return { head: RUN + (1 - RUN) * h, tail: tl, from: tl < 0.02 ? 0.55 : 0, to: ease(clamp((t - 0.75) / 0.25)), flow: false };
}

function LegView({ leg }: { leg: Leg }) {
  const top = 12 + leg.tail * ROW;
  const h = (leg.head - leg.tail) * ROW;
  return (
    <MiniRail n={2}>
      {h > 0.5 && (
        <span
          className="absolute left-1/2 z-[1] w-1 -translate-x-1/2 overflow-hidden rounded-full"
          style={{ top, height: h, background: G.g1, boxShadow: `0 0 6px ${G.g1}80` }}
        >
          {leg.flow && <span className="p1-flow absolute inset-x-0 -top-5 bottom-0" />}
        </span>
      )}
      {leg.from > 0.02 && (
        <At y={0}>
          <span className="z-[2] block">
            <GlowNew scale={leg.from} />
          </span>
        </At>
      )}
      {leg.to > 0.02 && (
        <At y={ROW}>
          <span className="z-[2] block">
            <GlowNew scale={leg.to} />
          </span>
        </At>
      )}
    </MiniRail>
  );
}

/** 單一時鐘：一個 requestAnimationFrame 驅動所有示範；先正向走完一段，再原路倒退 */
function useClock(period: number) {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (FREEZE !== null) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (n: number) => {
      setT(((n - t0) % period) / period);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [period]);
  return FREEZE ?? t;
}

function TrailSection() {
  const t = useClock(7000);
  // 0–0.5 正向（離站→行駛→到站），0.5–1 倒退（同一條路原路回去）
  const p = t < 0.5 ? t * 2 : 2 - t * 2;
  const frames = [0, 0.12, 0.25, 0.5, 0.75, 0.9, 1];
  const names = ["停靠", "離站", "行駛中", "行駛中", "到站", "收合", "停靠"];
  return (
    <Card title="2. 行駛中綠線的動效規則">
      <div className="grid grid-cols-[auto_1fr] items-start gap-5">
        <div className="grid justify-items-center gap-2">
          <Label>示範</Label>
          <LegView leg={legAt(p)} />
          <span className="text-[10px] text-text-tertiary tnum">{t < 0.5 ? "正向" : "倒退"}</span>
        </div>
        <div className="grid gap-2">
          <Label>分解（同一個函式畫出）</Label>
          <div className="flex flex-wrap gap-x-1 gap-y-3">
            {frames.map((f, i) => (
              <span key={f} className="grid justify-items-center gap-1">
                <LegView leg={legAt(f)} />
                <span className="text-[10px] text-text-secondary">{names[i]}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
      <ul className="grid list-disc gap-1 ps-5 text-sm leading-[1.6] text-text-secondary">
        <li>離站：綠點縮小，綠線從出發站中心往下一站長出，長到兩站中間</li>
        <li>行駛中：綠線停在中間，線上的光澤持續往前滑（無縫循環，不會跳回起點）</li>
        <li>到站：線頭先接上下一站，線尾再從出發站收進下一站，最後下一站的綠點長大</li>
        <li>倒退（資料變回上一站）：完全照原路反向播放，不會消失再出現</li>
      </ul>
    </Card>
  );
}

// ─────────────────────────── 3. 定位圖釘候選 ───────────────────────────
function PinA() {
  // A：Apple 地圖的「你的位置」：白框圓點
  return <span className="block size-3 rounded-full border-2 border-white bg-text-primary shadow-tag" />;
}
function PinB() {
  // B：SF Symbols location.fill 的定位箭頭（圓角）
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
      <path d="M13.6 2.4 2.9 6.9c-.7.3-.6 1.3.1 1.5l4 1 1 4c.2.7 1.2.8 1.5.1l4.5-10.7c.3-.5-.2-1-.4-.4Z" fill="#3E3E3E" stroke="#3E3E3E" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}
function NameRow({ name, pin }: { name: string; pin?: ReactNode }) {
  return (
    <span className="flex h-[52px] items-center ps-1 pe-2 text-sm font-bold leading-tight text-text-primary">
      <span className="relative flex min-w-0 items-center" style={{ paddingInlineStart: 20 }}>
        {pin && (
          <>
            <span aria-hidden="true" className="absolute -inset-y-1 -start-1 -end-2 rounded-full" style={{ background: G.g3, boxShadow: "inset 0 0 0 1px #ffffff, 0 1px 4px #0000001f" }} />
            <span className="absolute start-[3px] grid size-3.5 place-items-center">{pin}</span>
          </>
        )}
        <span className="relative">{name}</span>
      </span>
    </span>
  );
}
function PinSection() {
  const col = (label: string, pin: ReactNode) => (
    <div className="grid gap-0">
      <Label>{label}</Label>
      <NameRow name="行政大樓" />
      <NameRow name="百年樓" pin={pin} />
      <NameRow name="藝文中心" />
    </div>
  );
  return (
    <Card title="3. 離你最近的站：圖示候選">
      <div className="grid grid-cols-3 gap-2">
        {col("現況", <MapPin className="size-3.5 fill-primary text-text-primary" strokeWidth={2.25} />)}
        {col("A 你的位置圓點", <PinA />)}
        {col("B 定位箭頭", <PinB />)}
      </div>
      <ul className="grid list-disc gap-1 ps-5 text-sm leading-[1.6] text-text-secondary">
        <li>兩個候選都改成深灰（主要文字色），不再用綠色填色，避免和車的綠點混淆</li>
        <li>標籤底用淡綠（綠 3），外框改成白色細邊＋淺陰影，和路線圓牌、標籤同一種凸起質感</li>
        <li>A 是 iPhone 地圖「你在這裡」的樣子；B 是 iOS 的定位箭頭，和方向切換上的定位圖示同一家族</li>
      </ul>
    </Card>
  );
}

// ─────────────────────────── 4. 綠色色階 ───────────────────────────
const NOW_GREENS: [string, string, string][] = [
  ["#59CC95", "主色", "停靠中膠囊（路線頁）、下一班刻度、選取卡片外框、開關"],
  ["#81EDB9", "亮綠", "停靠中發光點（路線圖）、進站中站點、綠線起點"],
  ["#A2EECA", "亮綠 70%", "1 路尖峰區段"],
  ["#A5DEC3", "主色 50%", "停靠中脈動圈"],
  ["#C4EFDA", "亮綠 40%", "「幾分後發車」標籤"],
  ["#B0DBC7", "灰綠", "膠囊邊框"],
  ["#D0E6DB", "灰綠 50%", "1 路離峰區段"],
  ["#D6E8E0", "灰綠 40%", "「幾台行駛中」標籤"],
  ["#D4F9E7", "淡綠", "將進站膠囊、有車的路線圓牌、離你最近的站"],
  ["圖片", "進度條素材", "路線頁行駛段（點陣圖，自帶另一組綠）"],
];
const NEW_GREENS: [string, string, string][] = [
  [G.g1, "綠 1 主色", "車在這裡：停靠中綠點、行駛中綠線、「停靠中」膠囊；選取中的控制項"],
  [G.g2, "綠 2 亮綠", "快到了：進站中的下一站、「進站中」膠囊"],
  [G.g3, "綠 3 淡綠", "提示底色：將進站膠囊、有車的路線圓牌、幾分後發車標籤、離你最近的站、下一班"],
];
function Swatch({ c }: { c: string }) {
  return c.startsWith("#") ? (
    <span className="size-6 shrink-0 rounded-full border border-white shadow-tag" style={{ background: c }} />
  ) : (
    <span className="size-6 shrink-0 rounded-full border border-white shadow-tag" style={{ background: "linear-gradient(#81EDB9,#59CC95)" }} />
  );
}
function GreenTable({ rows }: { rows: [string, string, string][] }) {
  return (
    <ul className="grid gap-2">
      {rows.map(([c, n, use]) => (
        <li key={c + n} className="grid grid-cols-[24px_88px_1fr] items-center gap-3 text-sm">
          <Swatch c={c} />
          <span className="grid leading-tight">
            <span className="font-bold text-text-primary">{n}</span>
            <span className="text-[10px] text-text-tertiary tnum">{c}</span>
          </span>
          <span className="text-xs leading-[1.5] text-text-secondary">{use}</span>
        </li>
      ))}
    </ul>
  );
}
function GreenSection() {
  return (
    <Card title="4. 綠色色階">
      <div className="grid gap-5 md:grid-cols-2">
        <div className="grid content-start gap-2">
          <Label>現況：10 種綠</Label>
          <GreenTable rows={NOW_GREENS} />
        </div>
        <div className="grid content-start gap-2">
          <Label>方案：3 階，每階一種意思</Label>
          <GreenTable rows={NEW_GREENS} />
          <p className="text-xs leading-[1.6] text-text-secondary">
            不再用透明度另外調出新的綠；光暈只是綠 1 自己的光。灰綠退役，邊框改白色細邊。班表不再用綠色區分尖峰、離峰（改用文字與粗細），綠色只留給「現在／下一班」。
          </p>
        </div>
      </div>
    </Card>
  );
}

// ─────────────────────────── 5. 班表 ───────────────────────────
function byHour(times: string[]) {
  const m = new Map<number, string[]>();
  for (const t of times) {
    const h = Number(t.slice(0, 2));
    m.set(h, [...(m.get(h) ?? []), t]);
  }
  return [...m];
}
function Hero({ label, big, sub }: { label: string; big: string; sub?: string }) {
  return (
    <div className="grid gap-0.5 rounded-[20px] bg-surface px-4 py-3 shadow-crater">
      <span className="text-xs text-text-secondary">{label}</span>
      <span className="flex items-baseline gap-2">
        <span className="text-[30px] font-bold leading-tight text-text-primary tnum">{big}</span>
        {sub && <span className="text-sm font-medium text-text-secondary tnum">{sub}</span>}
      </span>
    </div>
  );
}
function Chip({ t, state }: { t: string; state: "past" | "next" | "later" }) {
  return (
    <span
      className={cn(
        "rounded-full px-2.5 py-1 text-center text-sm tnum",
        state === "past" && "text-text-tertiary line-through decoration-text-tertiary/60",
        state === "later" && "bg-surface text-text-primary shadow-tag",
        state === "next" && "font-bold text-text-primary shadow-tag-strong",
      )}
      style={state === "next" ? { background: G.g1 } : undefined}
    >
      {t}
    </span>
  );
}

/** 草稿 A：依小時分組的時刻格。已過的淡化、下一班用綠 1，現在這一小時之前的收起來 */
function TimesA({ id }: { id: string }) {
  const times = timesOf(id);
  const mins = times.map(toMins);
  const next = mins.findIndex((m) => m >= NOW);
  const rows = byHour(times);
  const curH = Math.floor(NOW / 60);
  const hidden = rows.filter(([h]) => h < curH).length;
  return (
    <div className="grid gap-3">
      <Hero label="下一班" big={times[next] ?? "末班已過"} sub={next >= 0 ? `${mins[next] - NOW} 分後` : undefined} />
      {hidden > 0 && <span className="px-1 text-xs font-medium text-text-secondary">› 更早的 {hidden} 個小時</span>}
      <div className="grid gap-2">
        {rows
          .filter(([h]) => h >= curH)
          .map(([h, ts]) => (
            <div key={h} className="grid grid-cols-[32px_1fr] items-center gap-2">
              <span className={cn("text-sm font-bold tnum", h === curH ? "text-text-primary" : "text-text-tertiary")}>{String(h).padStart(2, "0")}</span>
              <span className="flex flex-wrap gap-1.5">
                {ts.map((t) => {
                  const i = times.indexOf(t);
                  return <Chip key={t} t={t.slice(3)} state={i === next ? "next" : mins[i] < NOW ? "past" : "later"} />;
                })}
              </span>
            </div>
          ))}
      </div>
    </div>
  );
}

/** 草稿 B：下一班＋接下來三班（相對時間），完整時刻收在下面 */
function TimesB({ id }: { id: string }) {
  const times = timesOf(id);
  const mins = times.map(toMins);
  const next = mins.findIndex((m) => m >= NOW);
  const after = next >= 0 ? times.slice(next + 1, next + 4) : [];
  return (
    <div className="grid gap-3">
      <Hero label="下一班" big={times[next] ?? "末班已過"} sub={next >= 0 ? `${mins[next] - NOW} 分後` : undefined} />
      <ol className="grid gap-0">
        {after.map((t) => (
          <li key={t} className="flex items-center justify-between border-b border-white/80 py-2 text-base last:border-0">
            <span className="font-bold text-text-primary tnum">{t}</span>
            <span className="text-sm text-text-secondary tnum">{toMins(t) - NOW} 分後</span>
          </li>
        ))}
      </ol>
      <span className="px-1 text-sm font-medium text-text-secondary">› 全日 {times.length} 班（依小時排列，同草稿 A）</span>
    </div>
  );
}

/** 1 路：機動發車沒有固定時刻，改成「時段＋班距」清單，目前時段標出來 */
function Route1() {
  const info = INFO[0];
  const peaks = info.peaks!.map((p) => p.split("–").map(toMins) as [number, number]);
  const [s, e] = info.hours.map(toMins);
  const segs: { a: number; b: number; peak: boolean }[] = [];
  let cur = s;
  for (const [a, b] of peaks) {
    if (a > cur) segs.push({ a: cur, b: a, peak: false });
    segs.push({ a, b, peak: true });
    cur = b;
  }
  if (cur < e) segs.push({ a: cur, b: e, peak: false });
  const curIdx = segs.findIndex((g) => NOW >= g.a && NOW < g.b);
  const show = segs.slice(Math.max(0, curIdx), Math.max(0, curIdx) + 5);
  return (
    <div className="grid gap-3">
      <Hero label="目前" big={segs[curIdx]?.peak ? "約 5 分一班" : "約 8 分一班"} sub={segs[curIdx] ? `${segs[curIdx].peak ? "尖峰" : "離峰"}，到 ${fmt(segs[curIdx].b)}` : undefined} />
      <ol className="grid gap-0">
        {show.map((g, k) => (
          <li key={g.a} className="grid grid-cols-[96px_1fr_auto] items-center gap-2 border-b border-white/80 py-2 last:border-0">
            <span className={cn("text-sm tnum", k === 0 ? "font-bold text-text-primary" : "text-text-secondary")}>
              {fmt(g.a)}–{fmt(g.b)}
            </span>
            <span className={cn("text-sm", g.peak ? "font-bold text-text-primary" : "text-text-secondary")}>{g.peak ? "尖峰" : "離峰"}</span>
            <span className="text-sm text-text-secondary">{g.peak ? "約 5 分" : "約 8 分"}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function TimesSection() {
  return (
    <Card title="5. 路線頁班表">
      <p className="text-sm leading-[1.6] text-text-secondary">現況要左右滑時間軸、用刻度估時間，看不出精確分鐘。兩個草稿都把「下一班」放大，時刻直接寫出來（示範時間 {fmt(NOW)}）。</p>
      <div className="grid gap-6 md:grid-cols-3">
        <div className="grid content-start gap-2">
          <Label>草稿 A：依小時分組（2 路）</Label>
          <TimesA id="2" />
        </div>
        <div className="grid content-start gap-2">
          <Label>草稿 B：下一班＋接下來三班（3 路）</Label>
          <TimesB id="3" />
        </div>
        <div className="grid content-start gap-2">
          <Label>1 路（機動發車）</Label>
          <Route1 />
        </div>
      </div>
    </Card>
  );
}

// ─────────────────────────── 6. 停靠站視覺化 ───────────────────────────
/** 和首頁路線圖同一種語言：每站一列，上山、下山各一條軸，不停的站沒有點，折返站標出來 */
function StopsMap({ no }: { no: string }) {
  const info = INFO.find((r) => r.no === no)!;
  const [, up] = info.path[0];
  const [, down] = info.path[1];
  const H = 34;
  const cols: [string, string[], "↓" | "↑"][] = [
    ["上山", up, "↓"],
    ["下山", down, "↑"],
  ];
  return (
    <div className="grid content-start gap-2">
      <div className="flex items-center gap-2">
        <RouteBadge no={no} size="sm" />
        <span className="text-sm font-bold text-text-primary">{info.name}</span>
      </div>
      <div className="grid" style={{ gridTemplateColumns: "1fr 44px 44px" }}>
        <span />
        {cols.map(([n, , arrow]) => (
          <span key={n} className="text-center text-[11px] font-bold text-text-secondary">
            {n} {arrow}
          </span>
        ))}
        {up.map((s, i) => (
          <div key={s} className="contents">
            <span className="flex items-center gap-1.5 text-sm text-text-primary" style={{ height: H }}>
              <span className={s === info.turn ? "font-bold" : undefined}>{s}</span>
              {s === info.turn && <span className="rounded-full bg-surface px-1.5 py-0.5 text-[10px] font-medium text-text-secondary shadow-tag">折返</span>}
            </span>
            {cols.map(([n, list]) => {
              const on = list.includes(s);
              const idx = list.map((x) => up.indexOf(x));
              const lo = Math.min(...idx);
              const hi = Math.max(...idx);
              return (
                <span key={n} className="relative" style={{ height: H }}>
                  {i >= lo && i < hi && <span className="absolute left-1/2 top-1/2 w-1 -translate-x-1/2 rounded-full bg-surface shadow-dimple" style={{ height: H }} />}
                  {on && <span className="absolute left-1/2 top-1/2 z-[1] size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-surface shadow-dimple" />}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
function StopsSection() {
  return (
    <Card title="6. 班表與規定：停靠站">
      <p className="text-sm leading-[1.6] text-text-secondary">把「行政大樓 › 百年樓 › …」的文字改成小型路線圖：沿用首頁路線圖的軸線和站點，上山、下山各一條，不停的站沒有點（例如 2 路下山不經山居、自強十舍），折返站加標籤。</p>
      <div className="grid items-start gap-6 md:grid-cols-3">
        <StopsMap no="1" />
        <StopsMap no="2" />
        <StopsMap no="3" />
      </div>
    </Card>
  );
}

export function Polish1() {
  return (
    <main className="mx-auto flex max-w-[560px] flex-col gap-5 px-4 py-6 lg:max-w-[1200px]">
      <style>{`
        .p1-ring { box-shadow: 0 0 0 2px ${G.g1}; animation: p1-ring 2.4s cubic-bezier(.2,.6,.3,1) infinite; animation-delay: calc(-1ms * var(--p1-sync, 0)); }
        @keyframes p1-ring { 0% { transform: scale(1); opacity: .55 } 70%, 100% { transform: scale(2.4); opacity: 0 } }
        .p1-flow { background: repeating-linear-gradient(180deg, transparent 0 10px, #ffffff73 10px 14px, transparent 14px 20px); animation: p1-flow 800ms linear infinite; }
        @keyframes p1-flow { from { transform: translateY(-20px) } to { transform: translateY(0) } }
        @media (prefers-reduced-motion: reduce) { .p1-ring, .p1-flow { animation: none } }
      `}</style>
      <header className="grid gap-1 px-1">
        <h1 className="text-title2 font-bold text-text-primary">修正建議第一輪：方案草稿</h1>
        <p className="text-sm text-text-secondary">說明文件：docs/polish-1-review.md</p>
      </header>
      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <GlowSection />
        <TrailSection />
        <PinSection />
        <GreenSection />
      </div>
      <TimesSection />
      <StopsSection />
      <p className="flex items-center gap-1 px-1 text-xs text-text-tertiary">
        <LocateFixed className="size-3" aria-hidden="true" />
        草稿頁只在網址加 ?draft=polish-1 時出現
      </p>
    </main>
  );
}
