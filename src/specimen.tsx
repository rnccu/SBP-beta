import { StrictMode, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { Accordion } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTab } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { Here, LegBadge, RouteNo, RouteRow, SectionLabel, Timetable } from "./AppLegacy";
import type { LiveBus } from "./live";
import { BUS_DATA } from "./data";
import { compute } from "./logic";
import "./styles.css";
import { followTheme } from "./theme";

followTheme();

const COLORS = [
  { name: "政大藍", hex: "#23417D", pantone: "288 C", role: "主色：路線編號、有車行駛或即將發車的整列、標題", fg: "#FFFFFF", ratio: "白字 9.9:1" },
  { name: "白", hex: "#FFFFFF", pantone: "—", role: "頁面底色", fg: "#000000", ratio: "黑字 21:1" },
  { name: "暖灰", hex: "#D0CAC2", pantone: "2330 C", role: "分隔線；22% 淡色作次要底", fg: "#000000", ratio: "線條用，不承載文字" },
  { name: "政大紅", hex: "#BE3C32", pantone: "2350 C", role: "只標示「現在」：時刻格的下一班、目前尖峰時段", fg: "#FFFFFF", ratio: "白字 5.4:1" },
  { name: "黑", hex: "#000000", pantone: "Black 6 C", role: "內文、標籤列粗線", fg: "#FFFFFF", ratio: "對白 21:1" },
];

const DERIVED = [
  { name: "次要底", value: "暖灰 22% + 白 → #F5F3F2", use: "時刻格、分段切換底" },
  { name: "次要文字", value: "黑 55% + 暖灰 → #5E5B57", use: "對白 6.8:1、對次要底 6.1:1" },
  { name: "深色底", value: "政大藍 22% + 黑 → #080E1C", use: "深色模式頁面（手冊 D／E 反白）" },
  { name: "深色藍字", value: "政大藍 35% + 白 → #B2BCD2", use: "深色模式連結、折返站；對深色底 10.1:1" },
  { name: "深色紅字", value: "政大紅 72% + 白 → #D0736B", use: "深色模式紅字；對深色底 5.8:1" },
];

const SCALE = [
  { tag: "頁首標題", spec: "Crimson Text 700 · 22–28（隨螢幕寬度）/ 1", el: <span className="whitespace-nowrap font-serif text-[1.75rem] font-bold leading-none text-brand-ink">NCCU Shuttle</span> },
  { tag: "營運狀態", spec: "Noto Sans TC 500 · 13–15 / 1.6", el: <span className="whitespace-nowrap text-[15px] font-medium text-muted-foreground">假日 2、3 路營運中</span> },
  { tag: "區塊標題", spec: "Noto Serif TC 700 · 24 / 1.25", el: <span className="font-serif text-2xl font-bold text-brand-ink">班次資訊</span> },
  { tag: "發車時刻", spec: "Outfit 600 · 48 / 1 · tnum", el: <span className="font-sans text-time font-semibold tnum">17:50</span> },
  { tag: "目的地", spec: "Noto Sans TC 700 · 18 / 1.4", el: <span className="text-lg font-bold">往 六期運動場</span> },
  { tag: "內文", spec: "Noto Sans TC 400 · 16 / 1.6", el: <span>天然災害（如颱風）地方政府宣布停班時，校園接駁公車停止行駛。</span> },
  { tag: "小字", spec: "Noto Sans TC 400 · 14 / 1.6", el: <span className="text-sm">政大 2 路（右側隊伍）</span> },
  { tag: "標籤", spec: "Noto Sans TC 500 · 13 / 1.5", el: <span className="text-[13px] font-medium">停靠站</span> },
];

function Block({ zh, en, children }: { zh: string; en: string; children: ReactNode }) {
  return (
    <section className="grid gap-5">
      <SectionLabel zh={zh} en={en} />
      <div className="px-5">{children}</div>
    </section>
  );
}

function Specimen() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  const [tab, setTab] = useState("weekday");
  const toggle = () => {
    document.documentElement.dataset.theme = dark ? "light" : "dark";
    setDark(!dark);
  };
  const r2 = BUS_DATA.weekday[1];
  const r3 = BUS_DATA.weekday[2];
  const sampleNow = 17 * 60 + 47;
  // 組合示範用的即時位置：一台 2 路剛離開自強一二三舍，一台停在返程的藝文中心
  const sampleBuses: LiveBus[] = [
    { no: "2", dir: "up", stop: "自強一二三舍", onStop: false },
    { no: "2", dir: "down", stop: "藝文中心", onStop: true },
  ];

  return (
    <div className="mx-auto grid max-w-[880px] gap-10 pb-10 pt-4">
      <header>
        <SectionLabel zh="品牌範本" en="Style Guide" aside="依政大品牌識別手冊 2025.08 v4" />
        <div className="flex flex-wrap items-end justify-between gap-4 px-5 pt-5">
          <h1 className="font-serif text-display font-bold text-brand-ink dark:text-foreground">
            NCCU Shuttle
          </h1>
          <Button variant="outline" onClick={toggle}>
            {dark ? "看淺色模式" : "看深色模式"}
          </Button>
        </div>
        <p className="max-w-[40em] px-5 pt-3 text-muted-foreground">
          給在行政大樓站牌前等車的師生：一眼看到下一班幾點、排哪一隊、車開到哪裡。顏色只用手冊 P26 的五個標準色與它們的淡色；字體用手冊 P32–33 指定的兩組字體群。
        </p>
      </header>

      <Block zh="調色盤" en="Color">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
          {COLORS.map((c) => (
            <div key={c.hex} className="grid content-start gap-2">
              <div
                className="flex h-24 items-end rounded-lg border border-border p-3 font-sans text-sm"
                style={{ background: c.hex, color: c.fg }}
              >
                Aa 校車
              </div>
              <div className="text-sm leading-6">
                <div className="font-bold">{c.name}</div>
                <div className="font-sans tnum">{c.hex}{c.pantone !== "—" && <span className="block">PANTONE {c.pantone}</span>}</div>
                <div className="text-muted-foreground">{c.role}</div>
                <div className="text-muted-foreground">{c.ratio}</div>
              </div>
            </div>
          ))}
        </div>
        <dl className="mt-6">
          {DERIVED.map((d) => (
            <div key={d.name} className="grid grid-cols-[6em_minmax(0,1fr)] gap-x-3 border-t border-border py-3 text-sm sm:grid-cols-[6em_16em_minmax(0,1fr)]">
              <dt className="font-medium">{d.name}</dt>
              <dd className="font-sans tnum">{d.value}</dd>
              <dd className="col-start-2 text-muted-foreground sm:col-start-3">{d.use}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 grid gap-2">
          <div className="text-[13px] font-medium text-muted-foreground">即時位置標示</div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-2 text-brand-ink"><Here mark="stop" /><Here mark="arriving" /><Here mark="soon" /></span>
            <span className="flex items-center gap-2 rounded-sm bg-primary p-2 text-primary-foreground">
              <Here mark="stop" /><Here mark="arriving" /><Here mark="soon" /><LegBadge leg="去程" /><LegBadge leg="返程" />
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            即時位置一律用藍框（在藍底上反白），不用紅色。紅色只給時刻格的「下一班」與「目前尖峰時段」，避免整頁都在警示。
          </p>
        </div>
      </Block>

      <Block zh="字體" en="Typeface">
        <div className="grid gap-8 sm:grid-cols-2">
          <div className="grid gap-2">
            <div className="text-[13px] text-muted-foreground">襯線字體群（手冊 P32）：標題</div>
            <div className="font-serif text-4xl font-bold leading-tight">知行合一 創新未來</div>
            <div className="font-serif text-3xl font-semibold leading-tight" style={{ fontFamily: '"Crimson Text", serif' }}>
              Bridge the World
            </div>
            <p className="text-sm text-muted-foreground">
              手冊指定源流明體，但它沒有網頁字型服務，依手冊「選用風格相近的明體」改用 Noto Serif TC。只用在頁首標題與區塊標題，讓頁面帶有政大人文社科的書卷感。
            </p>
          </div>
          <div className="grid gap-2">
            <div className="text-[13px] text-muted-foreground">無襯線字體群（手冊 P33）：介面與數字</div>
            <div className="text-4xl font-bold leading-tight">知行合一 創新未來</div>
            <div className="font-sans text-3xl font-semibold leading-tight">Bridge the World 17:50</div>
            <p className="text-sm text-muted-foreground">
              Noto Sans TC 負責中文介面；Outfit 負責時刻與數字，並開啟等寬數字（tnum），時間每 15 秒更新時位數不會左右跳動。
            </p>
          </div>
        </div>
      </Block>

      <Block zh="字級階層" en="Type Scale">
        <div>
          {SCALE.map((s) => (
            <div key={s.tag} className="grid items-baseline gap-x-6 gap-y-1 border-t border-border py-4 sm:grid-cols-[11em_minmax(0,1fr)]">
              <div className="text-[13px] leading-5">
                <div className="font-medium">{s.tag}</div>
                <div className="font-sans text-muted-foreground">{s.spec}</div>
              </div>
              <div className="min-w-0">{s.el}</div>
            </div>
          ))}
        </div>
      </Block>

      <Block zh="間距與圓角" en="Spacing & Radius">
        <div className="grid gap-8 sm:grid-cols-2">
          <div className="grid gap-2">
            {[4, 8, 12, 16, 20, 24, 32, 40].map((n) => (
              <div key={n} className="flex items-center gap-3 text-sm">
                <span className="w-8 text-end font-sans tnum text-muted-foreground">{n}</span>
                <span className="h-3 rounded-[2px] bg-primary" style={{ width: n * 3 }} />
              </div>
            ))}
            <p className="mt-1 text-sm text-muted-foreground">頁面左右留白 20；列內間距 16；區塊之間 40。</p>
          </div>
          <div className="grid content-start gap-4">
            <div className="flex items-start gap-4">
              {[
                ["4", "rounded-sm", "即時位置標籤、時刻格"],
                ["6", "rounded-md", "路線編號、按鈕"],
                ["8", "rounded-lg", "測試面板外框"],
              ].map(([n, cls, use]) => (
                <div key={n} className="grid justify-items-center gap-2 text-center text-xs">
                  <span className={cn("size-14 border-2 border-primary", cls)} />
                  <span className="font-sans tnum">{n}px</span>
                  <span className="max-w-[7em] text-muted-foreground">
                    {use.split("、").map((u, i, all) => (
                      <span key={u} className="whitespace-nowrap">
                        {u}
                        {i < all.length - 1 ? "、" : ""}
                      </span>
                    ))}
                  </span>
                </div>
              ))}
            </div>
            <p className="text-sm text-muted-foreground">
              不用陰影分層。層級靠手冊式的細線：標籤列下一條黑色粗線，列與列之間一條暖灰細線；最重要的那一列直接整列上政大藍。
            </p>
          </div>
        </div>
      </Block>

      <Block zh="元件" en="Components · coss ui">
        <div className="grid gap-8">
          <div className="grid gap-2">
            <div className="text-[13px] text-muted-foreground">按鈕：主要／外框／文字／停用／鍵盤焦點</div>
            <div className="flex flex-wrap items-center gap-2">
              <Button>回到現在時間</Button>
              <Button variant="outline">+10</Button>
              <Button variant="ghost">展開班表</Button>
              <Button disabled>回到現在時間</Button>
              <Button variant="outline" className="ring-2 ring-ring ring-offset-2 ring-offset-background">鍵盤焦點</Button>
            </div>
          </div>
          <div className="grid gap-2">
            <div className="text-[13px] text-muted-foreground">分段切換（Tabs）</div>
            <Tabs value={tab} onValueChange={(v) => setTab(v as string)}>
              <TabsList size="lg" className="w-full max-w-sm">
                <TabsTab value="weekday">平日</TabsTab>
                <TabsTab value="weekend">假日</TabsTab>
              </TabsList>
            </Tabs>
          </div>
          <div className="grid gap-2">
            <div className="text-[13px] text-muted-foreground">輸入框：預設／錯誤／停用（只出現在測試版）</div>
            <div className="flex flex-wrap gap-2">
              <Input className="w-36 font-sans tnum" type="time" defaultValue="17:48" aria-label="預設" />
              <Input className="w-36 font-sans tnum" defaultValue="25:00" aria-invalid aria-label="錯誤" />
              <Input className="w-36 font-sans tnum" type="time" defaultValue="17:48" disabled aria-label="停用" />
            </div>
          </div>
          <div className="grid gap-2">
            <div className="text-[13px] text-muted-foreground">路線編號：一般／有車行駛或即將發車／收班</div>
            <div className="flex flex-wrap items-center gap-3">
              <RouteNo no="2" tone="solid" />
              <span className="rounded-md bg-primary p-2"><RouteNo no="2" tone="reverse" /></span>
              <span className="text-muted-foreground"><RouteNo no="1" tone="closed" /></span>
            </div>
          </div>
          <div className="grid gap-2">
            <div className="text-[13px] text-muted-foreground">時刻格：下一班／未到／已過</div>
            <div className="max-w-sm">
              <Timetable times={["17:20", "17:30", "18:00", "18:08", "18:16"]} now={sampleNow + 10} live />
            </div>
          </div>
        </div>
      </Block>

      <section className="grid gap-3">
        <SectionLabel zh="組合示範" en="Sample · 平日 17:47" aside="行政大樓發車" />
        <Accordion multiple defaultValue={["2"]} className="sm:mx-5">
          <RouteRow route={r2} c={compute(r2, false, sampleNow)} open now={sampleNow} buses={sampleBuses} />
          <RouteRow route={r3} c={compute(r3, false, sampleNow)} open={false} now={sampleNow} buses={sampleBuses} />
        </Accordion>
        <p className="px-5 text-sm text-muted-foreground">
          2 路有車行駛：整列藍色並展開，右側標示目前班次。3 路沒有車、下一班還有 13 分鐘：白色收合。即時位置為示範資料。
        </p>
      </section>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Specimen />
  </StrictMode>,
);
