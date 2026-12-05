import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTab } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { BUS_DATA, HOLI, INFO, INFO_WK, MODE_NOTE, SOURCE_URL, type Info, type Route } from "./data";
import { compute, fmt, phrases, statusOf, timesOf, toMins, type Computed } from "./logic";
import { TestPanel, type Override } from "./TestPanel";
import logoDark from "./assets/nccusa-logo-dark.png";
import logoLight from "./assets/nccusa-logo-light.png";

const TEST_MODE = false || new URLSearchParams(location.search).has("test");

type Mode = "weekday" | "weekend";

/* ---------- 共用小元件 ---------- */

export function Phr({ text }: { text: string }) {
  return (
    <>
      {phrases(text).map((p, i) => (
        <span key={i}>
          <span className="whitespace-nowrap">{p.trimEnd()}</span>
          {/\s$/.test(p) ? " " : ""}
        </span>
      ))}
    </>
  );
}

export function Nw({ children }: { children: ReactNode }) {
  return <span className="whitespace-nowrap">{children}</span>;
}

/** 品牌手冊的標籤列：中文＋英文小標，下面一條細線 */
export function SectionLabel({ zh, en, aside }: { zh: string; en: string; aside?: ReactNode }) {
  return (
    <div className="mx-5 flex items-baseline gap-2 border-b border-rule-strong pb-1.5 text-[13px] leading-5">
      <span className="font-medium">{zh}</span>
      <span className="text-muted-foreground">{en}</span>
      {aside && <span className="ms-auto text-muted-foreground">{aside}</span>}
    </div>
  );
}

export function RouteNo({ no, tone }: { no: string; tone: "solid" | "reverse" | "closed" }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-11 shrink-0 place-items-center rounded-md font-sans text-[1.375rem] font-semibold leading-none tnum",
        tone === "solid" && "bg-primary text-primary-foreground",
        tone === "reverse" && "bg-white text-nccu-blue",
        tone === "closed" && "border border-dashed border-current",
      )}
    >
      {no}
    </span>
  );
}

/* ---------- 即時班次 ---------- */

export function StatusBadge({ text, onBlue }: { text: string; onBlue: boolean }) {
  const now = text === "即將發車" || text === "發車中";
  return (
    <Badge
      size="lg"
      className={cn(
        "rounded-sm px-2 font-medium",
        now && "bg-now text-white",
        text === "營運中" && "bg-white text-nccu-blue",
        (text === "候車中" || text === "未發車") && "border-current bg-transparent text-current",
        text === "已收班" && "bg-muted text-muted-foreground",
        onBlue && !now && text !== "營運中" && "border-white/60",
      )}
    >
      {text}
    </Badge>
  );
}

export function RouteRow({ route, c, open, now }: { route: Route; c: Computed; open: boolean; now: number }) {
  const soon = c.state === "soon";
  const closed = c.state === "closed";
  const status = statusOf(route, c);

  const notYet = route.isDemand && c.isClosed && now < 450;
  const headTime = c.isClosed ? (notYet ? "尚未營運" : "末班車已過") : route.isDemand ? "機動發車" : c.bus!;
  const headIsWord = c.isClosed || route.isDemand;

  let big: string;
  let label: ReactNode;
  if (c.isClosed) {
    big = "--:--";
    label = route.isDemand ? (notYet ? "07:30 開始營運" : "服務結束") : "今日服務已結束";
  } else if (route.isDemand) {
    big = "機動發車";
    label = <Phr text="服務頻率：五到八分鐘一班" />;
  } else {
    big = c.bus!;
    label =
      c.diff < 0 ? <Phr text="發車中（三分鐘緩衝）" />
      : c.diff === 0 ? "現在發車"
      : c.diff > 60 ? <Phr text={`下一班發車（${c.bus}）`} />
      : <Phr text={`下一班發車（${c.diff} 分鐘後）`} />;
  }

  const sub = soon ? "text-primary-foreground/75" : "text-muted-foreground";

  return (
    <AccordionItem
      value={route.id}
      className={cn(
        "border-border transition-colors duration-200",
        soon && "border-white/25 bg-primary text-primary-foreground dark:border-white/25",
        closed && "text-muted-foreground",
      )}
    >
      <AccordionTrigger
        className={cn(
          "items-center gap-3.5 rounded-none px-5 py-4 text-base focus-visible:ring-inset",
          "[&>[data-slot=accordion-indicator]]:translate-y-0",
        )}
      >
        <RouteNo no={route.no} tone={closed ? "closed" : soon ? "reverse" : "solid"} />
        <span className="grid min-w-0 flex-1 leading-snug">
          <span className={cn("text-sm", sub)}>{route.name}</span>
          <span className="text-lg font-bold">{route.dest}</span>
        </span>
        <span className="grid justify-items-end">
          {open ? (
            <Badge
              variant="outline"
              size="lg"
              className={cn(
                "rounded-sm border-current bg-transparent px-2 text-current dark:bg-transparent",
              )}
            >
              {c.queue}
            </Badge>
          ) : (
            <span
              className={cn(
                "whitespace-nowrap tnum",
                headIsWord ? "text-base font-medium" : "font-sans text-[1.625rem] font-semibold leading-none",
              )}
            >
              {headTime}
            </span>
          )}
        </span>
      </AccordionTrigger>

      <AccordionPanel className={cn("grid gap-4 px-5 pb-5 text-base", soon ? "text-primary-foreground" : closed ? "text-muted-foreground" : "text-foreground")}>
        <div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <StatusBadge text={status} onBlue={soon} />
            <span className={cn("text-sm", sub)}>{label}</span>
          </div>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
            <span
              className={cn(
                "whitespace-nowrap tnum leading-none",
                route.isDemand ? "text-[2.25rem] font-bold" : "font-sans text-time font-semibold",
              )}
            >
              {big}
            </span>
            {!route.isDemand && !c.isClosed && (
              <span className="grid justify-items-end text-sm leading-6">
                <span className={sub}>後續班次</span>
                <span className="font-sans tnum font-medium">
                  {c.later.length ? c.later.join("　") : "末班已過"}
                </span>
              </span>
            )}
          </div>
        </div>

        <div>
          <div className={cn("mb-1.5 border-b pb-1 text-[13px]", sub, soon ? "border-white/30" : "border-border")}>
            停靠站
          </div>
          <ol
            className="grid grid-flow-col grid-cols-2 gap-x-4 gap-y-1 text-sm leading-6"
            style={{ gridTemplateRows: `repeat(${Math.ceil(route.stops.length / 2)}, auto)` }}
          >
            {route.stops.map((s, i) => (
              <li key={i} className="flex items-baseline gap-2 whitespace-nowrap">
                <span className={cn("w-4 text-end font-sans text-xs tnum", sub)}>{i + 1}</span>
                {s}
              </li>
            ))}
          </ol>
        </div>
      </AccordionPanel>
    </AccordionItem>
  );
}

/* ---------- 班次資訊 ---------- */

export function Timetable({ times, now, live }: { times: string[]; now: number; live: boolean }) {
  const next = live ? times.find((t) => toMins(t) + 3 >= now) : undefined;
  return (
    <div className="mt-1 grid grid-cols-[repeat(auto-fill,minmax(4.25rem,1fr))] gap-1">
      {times.map((t) => {
        const past = live && toMins(t) + 3 < now;
        return (
          <span
            key={t}
            aria-label={t === next ? `下一班 ${t}` : undefined}
            className={cn(
              "rounded-sm py-1.5 text-center font-sans text-[15px] tnum",
              t === next ? "bg-now font-semibold text-white" : past ? "text-muted-foreground/70" : "bg-muted",
            )}
          >
            {t}
          </span>
        );
      })}
    </div>
  );
}

function Peaks({ peaks, now, live }: { peaks: string[]; now: number; live: boolean }) {
  return (
    <div className="mt-1 grid grid-cols-[repeat(auto-fill,minmax(8.25rem,1fr))] gap-1">
      {peaks.map((p) => {
        const [a, b] = p.split("–").map(toMins);
        const cur = live && now >= a && now <= b;
        const past = live && now > b;
        return (
          <span
            key={p}
            className={cn(
              "rounded-sm py-1.5 text-center font-sans text-[15px] tnum",
              cur ? "bg-now font-semibold text-white" : past ? "text-muted-foreground/70" : "bg-muted",
            )}
          >
            {p}
          </span>
        );
      })}
    </div>
  );
}

export function Row({ k, full, children }: { k: string; full?: boolean; children: ReactNode }) {
  return (
    <div className={cn("grid gap-x-3 gap-y-1.5 border-t border-border py-3", full ? "grid-cols-1" : "grid-cols-[5em_minmax(0,1fr)]")}>
      <dt className="pt-px text-[13px] font-medium text-muted-foreground">{k}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}

function InfoRow({ r, now, live }: { r: Info; now: number; live: boolean }) {
  return (
    <AccordionItem value={r.id} className="border-border">
      <AccordionTrigger className="items-center gap-3.5 rounded-none px-5 py-4 text-base focus-visible:ring-inset [&>[data-slot=accordion-indicator]]:translate-y-0">
        <RouteNo no={r.no} tone="solid" />
        <span className="grid min-w-0 flex-1 leading-snug">
          <span className="text-sm text-muted-foreground">{r.name}</span>
          <span className="text-lg font-bold">
            <Nw>{r.ends[0]} –</Nw> <Nw>{r.ends[1]}</Nw>
          </span>
        </span>
        <span className="whitespace-nowrap font-sans text-sm font-medium tnum" aria-label={`${r.hours[0]} 至 ${r.hours[1]}`}>
          {r.hours[0]}–{r.hours[1]}
        </span>
      </AccordionTrigger>
      <AccordionPanel className="px-5 pb-5 text-base text-foreground">
        <dl>
          <Row k="服務時間">
            <Nw>{r.days}</Nw> <Nw>{r.hours[0]}–{r.hours[1]}</Nw>
          </Row>
          <Row k="行駛路線" full>
            <div className="grid gap-2">
              {r.path.map(([tag, stops]) => (
                <div key={tag} className="flex flex-wrap items-baseline gap-y-1">
                  <Badge variant="outline" className="me-2.5 rounded-sm border-current bg-transparent text-brand-ink dark:bg-transparent">
                    {tag}
                  </Badge>
                  {stops.map((s, i) => (
                    <span key={i} className="whitespace-nowrap">
                      {i > 0 && <span className="mx-1.5 text-[0.8em] text-muted-foreground" aria-hidden="true">→</span>}
                      <span className={cn(s === r.turn && "font-bold text-brand-ink")}>{s}</span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </Row>
          <Row k="發車時間（行政大樓）" full>
            {r.peaks ? (
              <>
                {r.freq!.map(([k, v]) => (
                  <div key={k}>
                    <Phr text={`${k}：${v}`} />
                  </div>
                ))}
                <div className="mt-2 text-sm text-muted-foreground">尖峰時段</div>
                <Peaks peaks={r.peaks} now={now} live={live} />
              </>
            ) : (
              <>
                <Timetable times={timesOf(r.timesFrom!)} now={now} live={live} />
                {r.freqNote && (
                  <div className="mt-2 grid gap-0.5 text-sm">
                    {r.freqNote.map((f) => (
                      <span key={f}>
                        <Phr text={f} />
                      </span>
                    ))}
                  </div>
                )}
              </>
            )}
            {live && (
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <i className="inline-block size-2.5 rounded-[2px] bg-now" />
                  {r.peaks ? "目前尖峰時段" : "下一班"}
                </span>
                <span>灰字：已過</span>
              </div>
            )}
          </Row>
          <Row k="搭乘提醒">
            <strong className="block border-s-2 border-brand-ink ps-2.5 font-bold">不可坐過折返站。</strong>
          </Row>
          {r.note && (
            <Row k="說明">
              <Phr text={r.note} />
            </Row>
          )}
        </dl>
      </AccordionPanel>
    </AccordionItem>
  );
}

/* ---------- 乘車資訊 ---------- */

const RIDE: { k: string; key?: boolean; body: ReactNode }[] = [
  {
    k: "收費", key: true,
    body: (
      <>
        <span className="block font-sans text-[1.75rem] font-semibold leading-tight">2 元</span>
        <Phr text="教職員工憑證免費搭乘。" />
      </>
    ),
  },
  { k: "搭乘對象", body: <><Phr text="本校學生、教職員工、退休人員及校友。" /><Nw>目前暫不提供</Nw><Nw>本校師生及教職員工</Nw><Nw>以外之民眾搭乘。</Nw></> },
  {
    k: "停駛",
    body: (
      <ul className="grid list-none gap-1.5">
        <li><Phr text="天然災害（如颱風）地方政府宣布停班時，校園接駁公車停止行駛。" /></li>
        <li><Phr text="農曆春節假期暫停服務；寒暑假另行公告。" /></li>
      </ul>
    ),
  },
  { k: "補班日", body: <><Nw>遇行政院</Nw><Nw>人事行政總處</Nw><Nw>補行上班日，</Nw><Phr text="依平常上課日班表行駛。" /></> },
  { k: "無障礙", key: true, body: <Phr text="車號 KKA-0967 為無障礙公車，可由公車動態系統查詢車號。" /> },
  { k: "禮讓座位", body: <Phr text="請禮讓座位給有需要的人（如退休人員）。" /> },
  {
    k: "聯絡電話",
    body: (
      <ul className="grid list-none gap-1.5">
        <li><Nw>校內服務電話：</Nw><a className="whitespace-nowrap text-brand-ink underline underline-offset-4" href="tel:+886229393091,62108">29393091 分機 62108</a></li>
        <li><Nw>欣欣客運客服專線：</Nw><a className="whitespace-nowrap text-brand-ink underline underline-offset-4" href="tel:+886223699696,245">23699696 轉 245</a></li>
      </ul>
    ),
  },
  { k: "異動公告", body: <Phr text="行車路線及時刻表如有更動，將公佈於總務處網頁。" /> },
];

/* ---------- 頁面 ---------- */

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

export default function App() {
  const [override, setOverride] = useState<Override>({ on: false, mins: 720, weekend: false });
  const { now, isWeekend } = useNow(override);
  const [manual, setManual] = useState<Record<string, boolean>>({});
  const [infoMode, setInfoMode] = useState<Mode | null>(null);
  const [infoOpen, setInfoOpen] = useState<string[]>([]);
  const [sectOpen, setSectOpen] = useState<string[]>([]);

  const routes = isWeekend ? BUS_DATA.weekend : BUS_DATA.weekday;
  const computed = useMemo(() => routes.map((r) => ({ r, c: compute(r, isWeekend, now) })), [routes, isWeekend, now]);
  const openIds = computed.filter(({ r, c }) => !(manual[r.id] ?? c.autoCollapsed)).map(({ r }) => r.id);
  const running = computed.filter(({ c }) => !c.isClosed).map(({ r }) => r.no);

  const today: Mode = isWeekend ? "weekend" : "weekday";
  const mode = infoMode ?? today;
  const live = mode === today;

  const changeOverride = (next: Override) => {
    setOverride(next);
    setManual({}); // 換時間後讓自動收合規則重新生效
  };

  return (
    <div className="mx-auto min-h-dvh max-w-[640px] pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]">
      <header>
        <div className="flex items-center gap-3 px-5 py-4">
          <img src={logoLight} alt="" className="h-12 w-auto dark:hidden" />
          <img src={logoDark} alt="" className="hidden h-12 w-auto dark:block" />
          <span className="grid leading-tight">
            <span className="text-[17px] font-bold">政大學生會</span>
            <span className="font-sans text-[13px] font-medium text-muted-foreground">NCCUSA</span>
          </span>
        </div>
        <SectionLabel
          zh="校園公車"
          en="Campus Shuttle"
          aside={
            <>
              <Nw>{isWeekend ? "假日" : "平日"}</Nw>{" "}
              <Nw>{running.length ? `${running.join("、")} 路營運中` : "今日全線已收班"}</Nw>
            </>
          }
        />
        <div className="flex items-end justify-between gap-4 px-5 pb-7 pt-5">
          <h1 className="font-serif text-display font-black tracking-[0.02em] text-brand-ink dark:text-foreground">
            恩嘻嘻優
            <br />
            校車在哪裡
          </h1>
          {override.on && (
            <span className="pb-1.5 text-end text-sm text-muted-foreground">
              測試時間
              <span className="block font-sans text-2xl font-semibold leading-none text-foreground tnum">{fmt(now)}</span>
            </span>
          )}
        </div>
      </header>

      {TEST_MODE && <TestPanel override={override} now={now} isWeekend={isWeekend} onChange={changeOverride} />}

      <main>
        <SectionLabel zh="即時班次" en="Departures" aside="行政大樓發車" />
        <Accordion
          multiple
          value={openIds}
          onValueChange={(vals) => {
            const v = vals as string[];
            setManual((m) => {
              const next = { ...m };
              for (const { r } of computed) {
                const wasOpen = openIds.includes(r.id);
                const isOpen = v.includes(r.id);
                if (wasOpen !== isOpen) next[r.id] = !isOpen;
              }
              return next;
            });
          }}
          className="border-b border-rule-strong"
        >
          {computed.map(({ r, c }) => (
            <RouteRow key={r.id} route={r} c={c} open={openIds.includes(r.id)} now={now} />
          ))}
        </Accordion>
      </main>

      <Accordion multiple value={sectOpen} onValueChange={(v) => setSectOpen(v as string[])} className="mt-10">
        <SectionLabel zh="班表與規定" en="Timetable & Rules" />
        <AccordionItem value="info" className="border-border">
          <AccordionTrigger className="items-center rounded-none px-5 py-5 focus-visible:ring-inset [&>[data-slot=accordion-indicator]]:size-5 [&>[data-slot=accordion-indicator]]:translate-y-0">
            <span className="grid gap-1">
              <span className="font-serif text-2xl font-bold leading-tight text-brand-ink dark:text-foreground">班次資訊</span>
              <span className="text-sm font-normal text-muted-foreground">{mode === "weekend" ? HOLI : "星期一至五上課日"}</span>
            </span>
          </AccordionTrigger>
          <AccordionPanel className="pb-6 text-base text-foreground">
            <div className="grid gap-3 px-5 pb-3">
              <Tabs value={mode} onValueChange={(v) => setInfoMode(v as Mode)}>
                <TabsList className="w-full" size="lg">
                  <TabsTab value="weekday">平日</TabsTab>
                  <TabsTab value="weekend">假日</TabsTab>
                </TabsList>
              </Tabs>
              {MODE_NOTE[mode] && (
                <p className="text-sm leading-6">
                  <Phr text={MODE_NOTE[mode]} />
                </p>
              )}
            </div>
            <Accordion
              key={mode}
              multiple
              value={infoOpen}
              onValueChange={(v) => setInfoOpen(v as string[])}
              className="border-t border-border"
            >
              {(mode === "weekend" ? INFO_WK : INFO).map((r) => (
                <InfoRow key={r.id} r={r} now={now} live={live} />
              ))}
            </Accordion>
            <p className="px-5 pt-4 text-[13px] text-muted-foreground">
              資料來源：
              <a className="text-brand-ink underline underline-offset-4" href={SOURCE_URL} target="_blank" rel="noopener">
                總務處公告（115-1）
              </a>
            </p>
          </AccordionPanel>
        </AccordionItem>

        <AccordionItem value="ride" className="border-b border-rule-strong">
          <AccordionTrigger className="items-center rounded-none px-5 py-5 focus-visible:ring-inset [&>[data-slot=accordion-indicator]]:size-5 [&>[data-slot=accordion-indicator]]:translate-y-0">
            <span className="grid gap-1">
              <span className="font-serif text-2xl font-bold leading-tight text-brand-ink dark:text-foreground">乘車資訊</span>
              <span className="text-sm font-normal text-muted-foreground">收費、停駛、無障礙公車、聯絡電話</span>
            </span>
          </AccordionTrigger>
          <AccordionPanel className="px-5 pb-6 text-base text-foreground">
            <dl>
              {RIDE.map((r) => (
                <Row key={r.k} k={r.k}>
                  {r.key ? <div className="border-s-2 border-brand-ink ps-2.5">{r.body}</div> : r.body}
                </Row>
              ))}
            </dl>
            <p className="border-t border-border pt-3 text-[13px] text-muted-foreground">資料來源：總務處事務組</p>
          </AccordionPanel>
        </AccordionItem>
      </Accordion>

      <footer className="grid gap-1 px-5 pb-10 pt-8 text-[13px] text-muted-foreground">
        <span className="font-medium text-foreground">政大學生會 NCCUSA</span>
        <span>© {new Date().getFullYear()} 政大學生會</span>
      </footer>
    </div>
  );
}
