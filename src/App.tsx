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
import { NO_VEHICLES, buildVehicles } from "./components/bus/vehicles";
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

/** 寬螢幕（≥ 1024px）：首頁變雙欄，路線頁改成首頁右欄 */
const WIDE = "(min-width: 1024px)";
function useWide() {
  const [wide, setWide] = useState(() => matchMedia(WIDE).matches);
  useEffect(() => {
    const m = matchMedia(WIDE);
    const on = () => setWide(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return wide;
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
  const wide = useWide();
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
  // 車輛位置只在這裡算一次（vehicles.ts）：首頁路線圖、路線摘要、路線頁、方向切換器都讀這一份，不再各算各的
  const vehicles = useMemo(() => buildVehicles(routes, buses), [routes, buses]);

  const today: Mode = isWeekend ? "weekend" : "weekday";

  const routeNo = /^route-(\d+)/.exec(hash)?.[1];
  const validRoute = routeNo && routeNo in { 1: 1, 2: 1, 3: 1 } ? routeNo : undefined;
  // 寬螢幕上路線頁就是首頁的右欄：網址仍是 #route-N（可分享、可上一頁），畫面不換
  const homeView = !guide && hash !== "info" && hash !== "ride" && (!validRoute || wide);
  // 寬螢幕右欄選了哪條：網址指定的優先，其次是這次瀏覽選過的，都沒有就是「現在最快來的那條」
  if (wide && validRoute) sessionStorage.setItem("sbp.route", validRoute);
  const soonest = [...computed].filter(({ c }) => !c.isClosed).sort((a, b) => a.c.diff - b.c.diff)[0]?.r.no;
  const selected = validRoute ?? sessionStorage.getItem("sbp.route") ?? soonest ?? "1";

  // 換畫面時回到頂端；寬螢幕在首頁右欄切換路線不算換畫面
  const screenKey = homeView ? "home" : `${hash}|${guide}`;
  useLayoutEffect(() => {
    scrollTo(0, 0);
  }, [screenKey]);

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
  if (guide) {
    screen = <Onboarding onDone={closeGuide} />;
  } else if (validRoute && !wide) {
    screen = (
      <BusRouteRealtime
        key={validRoute}
        no={validRoute}
        today={computed.find(({ r }) => r.no === validRoute)}
        now={now}
        isWeekend={isWeekend}
        vehicles={vehicles[validRoute] ?? NO_VEHICLES}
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
    screen = (
      <StationsOverview computed={computed} isWeekend={isWeekend} now={now} vehicles={vehicles} testSlot={testSlot} selected={wide ? selected : undefined} />
    );
  }

  // 自動適應：手機（360～430px）滿版，版面不變。
  //   平板直放（768～1023）：仍是單欄；首頁放寬到 720px，讓三張路線摘要能橫排
  //   寬螢幕（≥ 1024）：首頁雙欄最寬 1280px；班表與規定雙欄最寬 1100px；介紹頁與其他頁維持 560px 置中
  // 左右與上下都留 safe area（瀏海、圓角、橫放時的側邊）
  const width = guide
    ? "max-w-[560px]"
    : homeView
      ? "max-w-[560px] md:max-w-[720px] lg:max-w-[1280px]"
      : hash === "info" || hash === "ride"
        ? "max-w-[560px] lg:max-w-[1100px]"
        : "max-w-[560px]";
  return (
    <div className="min-h-dvh select-none">
      <div className={`mx-auto min-h-dvh w-full ${width} pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] pt-[env(safe-area-inset-top)]`}>
        {screen}
      </div>
    </div>
  );
}
