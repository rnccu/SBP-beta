// 校園公車：Figma「Open NCCU iOS」版。
// 畫面以網址 hash 切換，瀏覽器的上一頁與 iOS 的返回手勢都能用：
//   首頁（站點路線圖）→ #route-1／2／3（路線頁）→ #info（班表與規定）
//   舊網址：#routes、#stations 回首頁；#ride 到班表與規定的乘車規定；#route-2-WK 到 2 路
// 第一次打開先顯示介紹（Onboarding）。
// 時間、即時動態、測試模式的邏輯與舊版相同（舊版見 AppLegacy.tsx）。
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { BUS_DATA } from "./data";
import { compute, fmt } from "./logic";
import { mockLive, useLive, type LiveBus } from "./live";
import { TestPanel, type Override } from "./TestPanel";
import { BusRouteRealtime } from "./screens/BusRouteRealtime";
import { Onboarding } from "./screens/Onboarding";
import { hasSeenOnboarding, markOnboardingSeen, setGeoPref } from "./geo";
import { ScheduleInfo, type Mode } from "./screens/ScheduleInfo";
import { StationsOverview } from "./screens/StationsOverview";

const TEST_MODE = false || new URLSearchParams(location.search).has("test");
// 測試模式不擋介紹頁；?onboarding 強制顯示（截圖、討論用）
const SHOW_ONBOARDING = new URLSearchParams(location.search).has("onboarding") || (!TEST_MODE && !hasSeenOnboarding());
// ?test=10:15 直接以該測試時間開啟（加 &day=weekend 當作假日）（截圖、分享測試畫面用）；?test 不帶值則照舊從現在時間開始
const TEST_AT = /^(\d{1,2}):(\d{2})$/.exec(new URLSearchParams(location.search).get("test") ?? "");
const INITIAL_OVERRIDE: Override = TEST_AT
  ? { on: true, mins: Number(TEST_AT[1]) * 60 + Number(TEST_AT[2]), weekend: new URLSearchParams(location.search).get("day") === "weekend" }
  : { on: false, mins: 720, weekend: false };

function useNow(override: Override) {
  const [tick, setTick] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setTick(new Date()), 15000);
    return () => clearInterval(id);
  }, []);
  const isWeekend = override.on ? override.weekend : tick.getDay() === 0 || tick.getDay() === 6;
  const now = override.on ? override.mins : tick.getHours() * 60 + tick.getMinutes();
  return { now, isWeekend };
}

function useHash() {
  const [hash, setHash] = useState(() => location.hash.slice(1));
  // 這次開啟頁面後有沒有在站內換過畫面；有的話「返回」用瀏覽器上一頁，否則直接回首頁
  const moved = useRef(false);
  useEffect(() => {
    const on = () => {
      moved.current = true;
      setHash(location.hash.slice(1));
    };
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  const back = () => {
    if (moved.current && history.length > 1) history.back();
    else location.hash = "";
  };
  return { hash, back };
}

export default function App() {
  const [override, setOverride] = useState<Override>(INITIAL_OVERRIDE);
  const { now, isWeekend } = useNow(override);
  const { hash, back } = useHash();
  const [infoMode, setInfoMode] = useState<Mode | null>(null);
  const [guide, setGuide] = useState(SHOW_ONBOARDING);
  const closeGuide = (geo?: "on" | "off") => {
    markOnboardingSeen();
    if (geo) setGeoPref(geo);
    setGuide(false);
    // 看完就把 ?onboarding 測試參數拿掉，重新整理不會再出現
    const u = new URL(location.href);
    if (u.searchParams.has("onboarding")) {
      u.searchParams.delete("onboarding");
      history.replaceState(history.state, "", u);
    }
  };

  const routes = isWeekend ? BUS_DATA.weekend : BUS_DATA.weekday;
  const computed = useMemo(() => routes.map((r) => ({ r, c: compute(r, isWeekend, now) })), [routes, isWeekend, now]);
  const running = computed.filter(({ c }) => !c.isClosed).map(({ r }) => r.no);

  // 有路線營運時才抓即時動態；測試模式改用模擬位置，因為真實資料對不上測試時間
  const real = useLive(running.length > 0 && !override.on);
  const fetched = override.on ? mockLive(computed.filter(({ c }) => !c.isClosed).map(({ r }) => r), now) : real?.buses ?? null;
  // 有班表的路線在發車前 3 分鐘內，預設車已停在行政大樓（去程第一站）；即時資料已有車停在那裡就不重複加
  const parked: LiveBus[] = computed
    .filter(({ r, c }) => !r.isDemand && !c.isClosed && c.diff >= 0 && c.diff <= 3)
    .filter(({ r }) => !fetched?.some((b) => b.no === r.no && b.dir === "up" && b.onStop && b.stop === r.stops[0]))
    .map(({ r }) => ({ no: r.no, dir: "up", stop: r.stops[0], onStop: true }));
  const buses = fetched || parked.length ? [...(fetched ?? []), ...parked] : null;

  const today: Mode = isWeekend ? "weekend" : "weekday";

  // 換畫面時回到頂端（手機是整頁捲動；桌機的手機框是框內捲動）
  const frame = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    scrollTo(0, 0);
    if (frame.current) frame.current.scrollTop = 0;
  }, [hash, guide]);

  const testSlot = TEST_MODE || override.on ? (
    <div className="px-4 pt-4">
      {override.on && (
        <p className="pb-2 text-end text-sm text-text-secondary">
          測試時間 <span className="font-semibold text-text-primary tnum">{fmt(now)}</span>
        </p>
      )}
      {TEST_MODE && (
        <div className="[&>section]:mx-0 [&>section]:mb-0">
          <TestPanel override={override} now={now} isWeekend={isWeekend} onChange={setOverride} />
        </div>
      )}
    </div>
  ) : null;

  let screen;
  const routeNo = /^route-(\d+)/.exec(hash)?.[1];
  if (guide) {
    screen = <Onboarding onDone={closeGuide} />;
  } else if (routeNo && routeNo in { 1: 1, 2: 1, 3: 1 }) {
    screen = (
      <BusRouteRealtime
        key={routeNo}
        no={routeNo}
        today={computed.find(({ r }) => r.no === routeNo)}
        now={now}
        isWeekend={isWeekend}
        buses={buses}
        onBack={back}
        testSlot={testSlot}
      />
    );
  } else if (hash === "info" || hash === "ride") {
    screen = (
      <ScheduleInfo
        mode={infoMode ?? today}
        today={today}
        onMode={setInfoMode}
        now={now}
        focus={hash === "ride" ? "rules" : undefined}
        onGuide={() => setGuide(true)}
        onBack={back}
        testSlot={testSlot}
      />
    );
  } else {
    screen = <StationsOverview computed={computed} isWeekend={isWeekend} now={now} buses={buses} testSlot={testSlot} />;
  }

  // 寬度以 iPhone 15（393×852 pt）為基準。
  // 手機（≤ 430px）全螢幕；桌機把整個 App 放進 393×852 的手機框，框內捲動，方便測試與討論。
  return (
    <div className="min-h-dvh select-none min-[431px]:grid min-[431px]:place-items-center min-[431px]:bg-placeholder/40 min-[431px]:py-8">
      <div
        ref={frame}
        className="min-h-dvh pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] min-[431px]:h-[852px] min-[431px]:min-h-0 min-[431px]:w-[393px] min-[431px]:overflow-y-auto min-[431px]:overscroll-contain min-[431px]:rounded-[55px] min-[431px]:ring-[6px] min-[431px]:ring-text-primary min-[431px]:bg-background min-[431px]:shadow-popup min-[431px]:[scrollbar-width:none]"
      >
        {screen}
      </div>
      <p aria-hidden="true" className="hidden pt-3 text-xs text-text-secondary tnum min-[431px]:block">iPhone 15・393 × 852 pt</p>
    </div>
  );
}
