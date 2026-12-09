// 第一次打開時的介紹：三張卡，最後一張說明為什麼用定位，按「允許定位」才會跳出瀏覽器的權限詢問。
// 看過後記在這台裝置（localStorage）；首頁右上的 ⓘ、班表與規定頁的「定位與隱私」都能再打開。
import { LocateFixed } from "lucide-react";
import { useState, type ReactNode } from "react";
import busIcon from "@/assets/bus/bus.svg";
import stateAtStation from "@/assets/bus/state-at-station.svg";
import { Phr } from "@/components/bus/Phr";
import { RouteBadge } from "@/components/bus/RouteBadge";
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
      art: <MiniMap />,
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
        <span className="grid size-28 place-items-center rounded-full bg-surface shadow-crater">
          <LocateFixed className="size-12 text-primary" strokeWidth={2} aria-hidden="true" />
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

/** 第一張：縮小版的站點路線圖 */
function MiniMap() {
  const rail = "absolute left-1/2 w-1 -translate-x-1/2 rounded-full bg-surface shadow-dimple";
  const dot = "absolute left-1/2 size-3 -translate-x-1/2 rounded-full bg-surface shadow-dimple";
  return (
    <div className="numo-card flex gap-5 px-7 pb-5 pt-4">
      {[
        { no: "1", h: 2, glow: 0 },
        { no: "2", h: 4, bus: 1.5 },
        { no: "3", h: 3, glow: 2 },
      ].map((c) => (
        <div key={c.no} className="grid justify-items-center gap-2">
          <RouteBadge no={c.no} size="sm" live />
          <div className="relative w-6" style={{ height: 4 * 34 }}>
            <span className={rail} style={{ top: 6, height: c.h * 34 }} />
            {Array.from({ length: c.h + 1 }, (_, i) => (
              <span key={i} className={dot} style={{ top: i * 34 }} />
            ))}
            {c.glow !== undefined && (
              <img src={stateAtStation} alt="" className="absolute left-1/2 max-w-none -translate-x-1/2" style={{ top: c.glow * 34 - 27, width: 66 }} />
            )}
            {c.bus !== undefined && (
              <span className="absolute left-1/2 grid -translate-x-1/2 place-items-center rounded-full border border-white bg-surface px-1.5 py-1 shadow-bus-tag" style={{ top: c.bus * 34 - 6 }}>
                <img src={busIcon} alt="" width={14} height={14} />
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

/** 第二張：圖例放大版 */
function Legend() {
  const row = "flex items-center gap-4 text-start";
  return (
    <ul role="list" className="numo-card grid gap-4 px-6 py-5 text-base text-text-primary">
      <li className={row}>
        <span className="grid w-8 place-items-center">
          <span className="size-5 rounded-full bg-primary shadow-[0_0_10px_var(--color-primary)]" />
        </span>
        停在這一站
      </li>
      <li className={row}>
        <span className="grid w-8 place-items-center">
          <span className="grid place-items-center rounded-full border border-white bg-surface px-1.5 py-1 shadow-bus-tag">
            <img src={busIcon} alt="" width={14} height={14} />
          </span>
        </span>
        正在兩站之間行駛
      </li>
      <li className={row}>
        <span className="grid w-8 place-items-center">
          <span className="size-4 rounded-full bg-primary-light shadow-[0_0_8px_var(--color-primary-light)]" />
        </span>
        下一站，快到了
      </li>
      <li className={row}>
        <span className="grid w-8 place-items-center text-sm font-bold tnum">7'</span>
        幾分鐘後從行政大樓發車
      </li>
    </ul>
  );
}
