// 首頁：站點路線圖。去程／返程切換＋各站與各路線的即時狀態；下方是其他畫面的入口
import { useState, type ReactNode } from "react";
import { BusNavigationHeader } from "@/components/bus/BusNavigationHeader";
import { DirectionSegmentedControl } from "@/components/bus/DirectionSegmentedControl";
import { StationRouteMatrix } from "@/components/bus/StationRouteMatrix";
import { BusInfoTag, BusInfoTags } from "@/components/bus/BusInfoTags";
import { BusRouteList, SectionTitle } from "@/components/bus/BusRouteList";
import { Footer } from "./CampusBusHome";
import { mergedStops, type Dir } from "@/components/bus/realtime";
import type { Route } from "@/data";
import type { Computed } from "@/logic";
import type { LiveBus } from "@/live";

// ?dir=down 直接打開返程（截圖、討論用）
const INITIAL_DIR: Dir = new URLSearchParams(location.search).get("dir") === "down" ? "down" : "up";

type Props = {
  computed: { r: Route; c: Computed }[];
  isWeekend: boolean;
  buses: LiveBus[] | null;
  running: string[];
  onBack?: () => void;
  testSlot?: ReactNode;
};

export function StationsOverview({ computed, isWeekend, buses, running, onBack, testSlot }: Props) {
  const [dir, setDir] = useState<Dir>(INITIAL_DIR);
  const stations = mergedStops(
    computed.map(({ r }) => r),
    dir,
  );
  return (
    <>
      <BusNavigationHeader title="校園公車" onBack={onBack} />
      {testSlot}
      <main className="flex flex-col gap-4 px-4 pb-4 pt-3">
        <DirectionSegmentedControl
          label="行駛方向"
          value={dir}
          onChange={setDir}
          options={[
            { value: "up", label: "去程・上山" },
            { value: "down", label: "返程・下山" },
          ]}
        />
        <p role="status" className="px-0.5 text-xs text-text-secondary">
          {isWeekend ? "假日" : "平日"} {running.length ? `${running.join("、")} 路營運中` : "今日全線已收班"}
        </p>
        <StationRouteMatrix routes={computed} stations={stations} dir={dir} buses={buses} />
        <p className="px-0.5 text-xs leading-[1.5] text-text-secondary">點路線圓牌看該路線的停靠站、排隊位置與班表。</p>

        <section aria-labelledby="more-title" className="mt-2 flex flex-col gap-3">
          <SectionTitle id="more-title">更多</SectionTitle>
          <BusRouteList
            items={[
              {
                key: "routes",
                href: "#routes",
                title: "路線列表",
                tags: (
                  <BusInfoTags>
                    <BusInfoTag>下一班</BusInfoTag>
                    <BusInfoTag>排隊位置</BusInfoTag>
                  </BusInfoTags>
                ),
              },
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
