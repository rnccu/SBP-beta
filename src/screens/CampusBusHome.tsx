// Figma campusBusHome（1:2623）
// 「我的動線」（個人課表）與鬧鐘提醒需要登入與課表資料，本版不做；下方加上「班表與規定」入口，原本頁面的班次資訊與乘車資訊都從這裡進去。
import type { ReactNode } from "react";
import { BusInfoTag, BusInfoTags } from "@/components/bus/BusInfoTags";
import { BusNavigationHeader } from "@/components/bus/BusNavigationHeader";
import { BusRouteList, SectionTitle, type BusRouteListItem } from "@/components/bus/BusRouteList";
import { Phr } from "@/components/bus/Phr";
import { routeTitle } from "@/components/bus/realtime";
import { INFO, MODE_NOTE, type Route } from "@/data";
import { toMins, type Computed } from "@/logic";
import type { LiveBus } from "@/live";
import logoLight from "@/assets/nccusa-logo-light.png";
import chevronRight from "@/assets/bus/chevron-right.svg";

type Props = {
  computed: { r: Route; c: Computed }[];
  isWeekend: boolean;
  now: number;
  buses: LiveBus[] | null;
  running: string[];
  testSlot?: ReactNode;
};

function statusTag(r: Route, c: Computed, now: number, running: boolean): { tone: "default" | "frequency" | "eta"; text: string } {
  if (c.isClosed && !running) return { tone: "default", text: r.isDemand && now < 450 ? "尚未營運" : "末班已過" };
  if (r.isDemand) {
    // 1 路：依目前是否尖峰顯示班距
    const info = INFO.find((i) => i.id === "1");
    const peak = info?.peaks?.some((p) => {
      const [a, b] = p.split("–").map(toMins);
      return now >= a && now <= b;
    });
    const f = info?.freq?.find(([k]) => k === (peak ? "尖峰時段" : "離峰時段"))?.[1].replace("約 ", "") ?? "機動發車";
    return { tone: "frequency", text: f };
  }
  if (!c.bus) return { tone: "default", text: "末班已過" };
  return { tone: "eta", text: c.diff > 0 && c.diff <= 10 ? `${c.diff} 分後發車` : `${c.bus} 發車` };
}

export function CampusBusHome({ computed, isWeekend, now, buses, running, testSlot }: Props) {
  const day = isWeekend ? "假日" : "平日";
  const items: BusRouteListItem[] = computed.map(({ r, c }) => {
    const live = buses?.filter((b) => b.no === r.no).length ?? 0;
    const st = statusTag(r, c, now, live > 0);
    const queue = !c.isClosed ? c.queue : null;
    return {
      key: r.id,
      href: `#route-${r.id}`,
      title: routeTitle(r),
      label: [routeTitle(r), day, queue && `排${queue}`, st.text, live > 0 && `${live} 台車行駛中`].filter(Boolean).join("，"),
      tags: (
        <BusInfoTags>
          <BusInfoTag>{day}</BusInfoTag>
          <BusInfoTag tone={st.tone}>{st.text}</BusInfoTag>
          {queue && <BusInfoTag>{queue}</BusInfoTag>}
          {live > 0 && <BusInfoTag tone="frequency">{live} 台行駛中</BusInfoTag>}
        </BusInfoTags>
      ),
    };
  });

  return (
    <>
      <BusNavigationHeader title="校園公車" />
      {testSlot}
      <main className="flex flex-col gap-5 p-4">
        <a
          href={`#stations`}
          className="numo-card flex items-center justify-between gap-3 px-6 py-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="grid gap-0.5">
            <span className="text-xl font-bold leading-[1.5] text-text-secondary">站點路線圖</span>
            <span className="text-xs text-text-secondary">各站一次看三條路線的車在哪（試作）</span>
          </span>
          <img src={chevronRight} alt="" width={28} height={28} className="shrink-0" />
        </a>

        <section aria-labelledby="realtime-title" className="flex flex-col gap-3">
          <SectionTitle
            id="realtime-title"
            aside={
              <p role="status" className="text-xs text-text-secondary">
                {day} {running.length ? `${running.join("、")} 路營運中` : "今日全線已收班"}
              </p>
            }
          >
            公車即時動態
          </SectionTitle>
          <BusRouteList items={items} />
          <p className="px-0.5 text-xs leading-[1.5] text-text-secondary">
            {isWeekend ? <Phr text={MODE_NOTE.weekend} /> : "行政大樓發車。點路線看停靠站與即時位置。"}
          </p>
        </section>

        <section aria-labelledby="rules-title" className="flex flex-col gap-3">
          <SectionTitle id="rules-title">班表與規定</SectionTitle>
          <BusRouteList
            items={[
              {
                key: "info",
                href: "#info",
                title: "班次資訊",
                tags: (
                  <BusInfoTags>
                    <BusInfoTag>平日</BusInfoTag>
                    <BusInfoTag>假日</BusInfoTag>
                  </BusInfoTags>
                ),
              },
              {
                key: "ride",
                href: "#ride",
                title: "乘車資訊",
                tags: (
                  <BusInfoTags>
                    <BusInfoTag>收費</BusInfoTag>
                    <BusInfoTag>搭乘對象</BusInfoTag>
                    <BusInfoTag>停駛</BusInfoTag>
                  </BusInfoTags>
                ),
              },
            ]}
          />
        </section>
      </main>
      <Footer />
    </>
  );
}

export function Footer() {
  return (
    <footer className="flex items-center gap-3 px-5 pb-10 pt-6">
      <img src={logoLight} alt="" className="h-10 w-auto" />
      <span className="grid leading-tight">
        <span className="text-sm font-bold text-text-primary">政大學生會</span>
        <span lang="en" className="text-xs font-medium text-text-secondary">NCCUSA</span>
        <span className="mt-1 text-xs text-text-secondary">© {new Date().getFullYear()} 政大學生會</span>
      </span>
    </footer>
  );
}
