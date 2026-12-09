// 第一次打開時的介紹：三張卡，最後一張說明為什麼用定位，按「允許定位」才會跳出瀏覽器的權限詢問。
// 看過後記在這台裝置（localStorage）；首頁右上的 ⓘ、班表與規定頁的「定位與隱私」都能再打開。
import { LocateFixed } from "lucide-react";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import busIcon from "@/assets/bus/bus.svg";
import stateAtStation from "@/assets/bus/state-at-station.svg";
import logo from "@/assets/logo-buswhere.svg";
import { Phr } from "@/components/bus/Phr";
import { cn } from "@/lib/utils";

type Props = {
  /** geo：使用者在最後一張的選擇；略過則為 undefined */
  onDone: (geo?: "on" | "off") => void;
};

const btn = "flex h-12 w-full cursor-pointer items-center justify-center rounded-full text-base font-bold outline-none focus-visible:ring-2 focus-visible:ring-ring";
const primary = cn(btn, "border border-white bg-primary text-text-primary shadow-pill-active");
const quiet = cn(btn, "text-text-secondary");

export function Onboarding({ onDone }: Props) {
  // ?onboarding=2 直接打開第 2 張（截圖、討論用）
  const [step, setStep] = useState(() => Math.min(2, Math.max(0, (Number(new URLSearchParams(location.search).get("onboarding")) || 1) - 1)));
  const cards: { art: ReactNode; title: string; body: ReactNode }[] = [
    {
      art: (
        <div className="grid justify-items-center gap-5">
          <span className="motion-safe:animate-[ob-pop_.6s_cubic-bezier(.34,1.56,.64,1)_both]">
            <img src={logo} alt="" width={132} height={132} className="motion-safe:animate-[ob-float_3.2s_ease-in-out_.6s_infinite]" />
          </span>
          <Ride axis="x" stops={4} gap={72} />
        </div>
      ),
      title: "校車在哪裡？",
      body: (
        <>
          政大校園公車 1、2、3 路
          <br />
          現在開到哪一站，一張圖看完。
        </>
      ),
    },
    {
      art: <Legend />,
      title: "怎麼看這張圖",
      body: (
        <>
          每條直線是一條路線，左邊是站名。
          <br />
          上方切換去程（上山）或返程（下山）。
        </>
      ),
    },
    {
      art: (
        <span className="relative grid size-28 place-items-center rounded-full bg-surface shadow-crater">
          <span className="absolute inset-6 rounded-full bg-primary/25 motion-safe:animate-ping" />
          <LocateFixed className="relative size-12 text-primary motion-safe:animate-[ob-float_3.2s_ease-in-out_infinite]" strokeWidth={2} aria-hidden="true" />
        </span>
      ),
      title: "用位置幫你選方向",
      body: (
        <>
          <p>
            <Phr text="人在藝文中心、自強十舍、山居學習中心、研創中心、六期運動場，多半是要下山，會直接打開返程。" />
          </p>
          <ul role="list" className="mt-4 grid gap-2 text-start text-sm">
            <Point>只在這支手機上找最近的站牌，位置不上傳、不儲存。</Point>
            <Point>只在打開時查一次，不在背景追蹤。</Point>
            <Point>不允許也能用：預設去程，隨時可手動切換。</Point>
          </ul>
        </>
      ),
    },
  ];
  const last = step === cards.length - 1;
  const card = cards[step];

  return (
    <main aria-labelledby="ob-title" className="flex min-h-dvh flex-col px-6 pb-8 pt-6 min-[431px]:min-h-full">
      <div className="flex h-11 justify-end">
        {!last && (
          <button type="button" className="cursor-pointer px-2 text-sm font-medium text-text-secondary" onClick={() => setStep(cards.length - 1)}>
            略過
          </button>
        )}
      </div>

      <div key={step} className="flex flex-1 flex-col items-center justify-center gap-6 text-center motion-safe:animate-[ob-in_.35s_ease-out]">
        <div className="grid h-52 place-items-center" aria-hidden="true">
          {card.art}
        </div>
        <h1 id="ob-title" className="text-[28px] font-bold leading-tight text-text-primary">
          {card.title}
        </h1>
        <div className="max-w-[320px] text-base leading-[1.6] text-text-secondary">{card.body}</div>
      </div>

      <div className="grid gap-3 pt-6">
        <ol aria-label={`第 ${step + 1} 張，共 ${cards.length} 張`} className="mb-2 flex justify-center gap-2">
          {cards.map((_, i) => (
            <li key={i} aria-hidden="true" className={cn("h-2 rounded-full transition-all", i === step ? "w-6 bg-primary" : "w-2 bg-placeholder")} />
          ))}
        </ol>
        {last ? (
          <>
            <button type="button" className={primary} onClick={() => onDone("on")}>
              <LocateFixed className="me-2 size-5" aria-hidden="true" />
              允許定位
            </button>
            <button type="button" className={quiet} onClick={() => onDone("off")}>
              先不要
            </button>
          </>
        ) : (
          <button type="button" className={primary} onClick={() => setStep(step + 1)}>
            下一步
          </button>
        )}
      </div>
    </main>
  );
}

function Point({ children }: { children: ReactNode }) {
  return (
    <li className="flex gap-2">
      <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
      <span>{children}</span>
    </li>
  );
}

// ── 動效：一台車沿路線開，停站（發光點）→ 在路上（公車圖示，該段變綠、下一站淡綠）→ 停下一站，循環 ──
// 系統設定「減少動態效果」時停在第一個狀態不動。

type Phase = { kind: "stop" | "move"; at: number };

function phasesOf(stops: number): Phase[] {
  const out: Phase[] = [];
  for (let i = 0; i < stops; i++) {
    out.push({ kind: "stop", at: i });
    if (i < stops - 1) out.push({ kind: "move", at: i });
  }
  return out;
}

/** 每 ms 毫秒前進一格；回傳目前格數與第幾輪（換輪時車直接回到起點，不倒著滑回去） */
function useCycle(len: number, ms: number) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setN((x) => x + 1), ms);
    return () => clearInterval(id);
  }, [ms]);
  return { i: n % len, loop: Math.floor(n / len) };
}

function Ride({ axis, stops, gap, onPhase }: { axis: "x" | "y"; stops: number; gap: number; onPhase?: (p: Phase) => void }) {
  const phases = phasesOf(stops);
  const { i, loop } = useCycle(phases.length, 1100);
  const p = phases[i];
  useEffect(() => onPhase?.(p), [i]);
  const len = (stops - 1) * gap;
  // 沿著軸的位置 → 樣式
  const at = (v: number): CSSProperties => (axis === "x" ? { left: v, top: "50%" } : { top: v, left: "50%" });
  const busPos = p.kind === "stop" ? p.at * gap : p.at * gap + gap / 2;
  const box: CSSProperties = axis === "x" ? { width: len, height: 28 } : { width: 28, height: len };
  const center = "absolute -translate-x-1/2 -translate-y-1/2";

  return (
    <div className="relative" style={box}>
      {/* 軌道 */}
      <span className={cn("absolute rounded-full bg-surface shadow-dimple", axis === "x" ? "inset-x-0 top-1/2 h-1 -translate-y-1/2" : "inset-y-0 left-1/2 w-1 -translate-x-1/2")} />
      {/* 行駛中的段變綠 */}
      {p.kind === "move" && (
        <span
          key={`leg-${loop}-${i}`}
          className={cn("absolute rounded-full bg-primary motion-safe:animate-[ob-in_.3s_ease-out]", axis === "x" ? "top-1/2 h-1 -translate-y-1/2" : "left-1/2 w-1 -translate-x-1/2")}
          style={axis === "x" ? { left: p.at * gap, width: gap } : { top: p.at * gap, height: gap }}
        />
      )}
      {/* 站點；行駛中時下一站是淡綠的「進站中」 */}
      {Array.from({ length: stops }, (_, k) => (
        <span
          key={k}
          className={cn(
            center,
            "size-3.5 rounded-full transition-colors duration-500",
            p.kind === "move" && k === p.at + 1 ? "bg-primary-light shadow-[0_0_8px_var(--color-primary-light)]" : "bg-surface shadow-dimple",
          )}
          style={at(k * gap)}
        />
      ))}
      {/* 車：停站時是發光點，在路上是公車圖示 */}
      <span
        key={`bus-${loop}`}
        className={cn(center, "z-[2] grid place-items-center", loop > 0 || i > 0 ? "transition-[left,top] duration-700 ease-in-out" : "")}
        style={at(busPos)}
      >
        {p.kind === "stop" ? (
          <span className="relative grid size-5 place-items-center">
            <span className="absolute inset-0 rounded-full bg-primary/50 motion-safe:animate-ping" />
            <img src={stateAtStation} alt="" className="absolute max-w-none" style={{ width: 66, left: -23, top: -23 }} />
          </span>
        ) : (
          <span className="grid place-items-center rounded-full border border-white bg-surface px-1.5 py-1 shadow-bus-tag">
            <img src={busIcon} alt="" width={14} height={14} />
          </span>
        )}
      </span>
    </div>
  );
}

/** 第二張：左邊一條會動的路線，右邊圖例跟著亮起目前的狀態 */
function Legend() {
  const [p, setP] = useState<Phase>({ kind: "stop", at: 0 });
  const row = (on: boolean) => cn("flex items-center gap-4 text-start transition-opacity duration-300", on ? "opacity-100" : "opacity-40");
  return (
    <div className="numo-card flex items-center gap-6 py-5 pe-6 ps-5">
      <Ride axis="y" stops={3} gap={64} onPhase={setP} />
      <ul role="list" className="grid gap-4 text-base text-text-primary">
        <li className={row(p.kind === "stop")}>
          <span className="grid w-8 place-items-center">
            <span className="size-5 rounded-full bg-primary shadow-[0_0_10px_var(--color-primary)]" />
          </span>
          停在這一站
        </li>
        <li className={row(p.kind === "move")}>
          <span className="grid w-8 place-items-center">
            <span className="grid place-items-center rounded-full border border-white bg-surface px-1.5 py-1 shadow-bus-tag">
              <img src={busIcon} alt="" width={14} height={14} />
            </span>
          </span>
          在兩站之間
        </li>
        <li className={row(p.kind === "move")}>
          <span className="grid w-8 place-items-center">
            <span className="size-4 rounded-full bg-primary-light shadow-[0_0_8px_var(--color-primary-light)]" />
          </span>
          下一站，快到了
        </li>
        <li className={row(true)}>
          <span className="grid w-8 place-items-center text-sm font-bold tnum">7'</span>
          幾分後發車
        </li>
      </ul>
    </div>
  );
}
