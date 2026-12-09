// 首頁：站點路線圖。去程／返程切換＋各站與各路線的即時狀態；下方是其他畫面的入口
import { useEffect, useRef, useState, type ReactNode } from "react";
import { LocateFixed } from "lucide-react";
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
import { STOP_COORDS, dirForStop, locateOnce, nearestStop } from "@/geo";

const params = new URLSearchParams(location.search);
// ?dir=up／down 指定方向，優先於定位（截圖、討論用）
const DIR_PARAM: Dir | null = params.get("dir") === "down" ? "down" : params.get("dir") === "up" ? "up" : null;
// 測試模式下 ?at=站名 模擬「人在這一站」
const AT_PARAM = params.has("test") ? params.get("at") : null;

type Props = {
  computed: { r: Route; c: Computed }[];
  isWeekend: boolean;
  buses: LiveBus[] | null;
  running: string[];
  onBack?: () => void;
  testSlot?: ReactNode;
};

export function StationsOverview({ computed, buses, onBack, testSlot }: Props) {
  const [dir, setDir] = useState<Dir>(DIR_PARAM ?? "up");
  // 依位置自動選了方向時記下站名，在切換器上顯示小定位圖示
  const [autoStop, setAutoStop] = useState<string | null>(null);
  const manual = useRef(false);
  useEffect(() => {
    if (DIR_PARAM) return;
    let alive = true;
    const pick = (stop: string | null) => {
      if (!alive || manual.current || !stop) return;
      setDir(dirForStop(stop));
      setAutoStop(stop);
    };
    if (AT_PARAM) pick(AT_PARAM in STOP_COORDS ? AT_PARAM : null);
    else locateOnce().then((pos) => pick(pos && nearestStop(pos)));
    return () => {
      alive = false;
    };
  }, []);
  const choose = (d: Dir) => {
    manual.current = true;
    setAutoStop(null);
    setDir(d);
  };
  const stations = mergedStops(
    computed.map(({ r }) => r),
    dir,
  );
  return (
    <>
      <BusNavigationHeader title="校車在哪裡？" onBack={onBack} />
      {testSlot}
      <main className="flex flex-col gap-4 px-4 pb-4 pt-3">
        <DirectionSegmentedControl
          label="行駛方向"
          value={dir}
          onChange={choose}
          options={[
            { value: "up", label: "去程・上山" },
            { value: "down", label: "返程・下山" },
          ]}
          marker={
            autoStop ? (
              <>
                <LocateFixed aria-hidden="true" className="size-3.5 shrink-0 text-primary" strokeWidth={2.5} />
                <span className="sr-only">（依你的位置：{autoStop}）</span>
              </>
            ) : null
          }
        />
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
