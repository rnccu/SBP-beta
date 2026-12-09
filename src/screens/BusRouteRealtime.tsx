// Figma busRouteOneRealtime／Two／Three（1:2665、1:2683、1:2701）
// 「即時動態回報」（擁擠度）需要使用者回報資料，本版不做；該位置改放這條路線的 busRouteInfo（班表、班距、規定），右上 ⓘ 捲到那裡。
import { Info } from "lucide-react";
import { useState, type ReactNode } from "react";
import { BusNavigationHeader, GlassIconButton } from "@/components/bus/BusNavigationHeader";
import { BusRouteInfo } from "@/components/bus/BusRouteInfo";
import { SectionTitle } from "@/components/bus/BusRouteList";
import { DirectionSegmentedControl } from "@/components/bus/DirectionSegmentedControl";
import { StationListWithProgress, type Departure } from "@/components/bus/StationListWithProgress";
import { defaultDir, dirLabel, routeTitle, spotsOf, stopsOf, type Dir } from "@/components/bus/realtime";
import { INFO, INFO_WK, type Route } from "@/data";
import type { Computed } from "@/logic";
import type { LiveBus } from "@/live";

type Props = {
  r: Route;
  c: Computed;
  now: number;
  isWeekend: boolean;
  buses: LiveBus[] | null;
  onBack: () => void;
  testSlot?: ReactNode;
};

function departureOf(r: Route, c: Computed, now: number): Departure {
  if (r.isDemand) {
    if (!c.isClosed) return { big: "機動發車" };
    return { big: now < 450 ? "尚未營運" : "末班已過" };
  }
  if (c.isClosed || !c.bus) return { big: "末班已過" };
  if (c.diff > 0 && c.diff <= 10) return { big: String(c.diff), small: "分後發車", sr: "下一班 " };
  if (c.diff <= 0) return { big: "即將", small: "發車", sr: "下一班 " };
  return { big: c.bus, small: "發車", sr: "下一班 " };
}

export function BusRouteRealtime({ r, c, now, isWeekend, buses, onBack, testSlot }: Props) {
  const mine = buses?.filter((b) => b.no === r.no) ?? [];
  const [dir, setDir] = useState<Dir>(() => defaultDir(r, buses));
  const stops = stopsOf(r, dir);
  const spots = spotsOf(r, dir, mine);
  const info = (isWeekend ? INFO_WK : INFO).find((i) => (i.timesFrom ?? i.id) === r.id || i.id === r.id);
  const title = routeTitle(r);

  const sub = (i: number) => {
    if (dir !== "up" || i !== 0 || c.isClosed) return null;
    return <span className="truncate text-xs text-text-secondary">排{c.queue}</span>;
  };

  return (
    <>
      <BusNavigationHeader
        title={title}
        onBack={onBack}
        action={
          info && (
            <GlassIconButton label={`${title}班次資訊`} onClick={() => document.getElementById("route-info")?.scrollIntoView({ behavior: "smooth" })}>
              <Info className="size-6" strokeWidth={2} aria-hidden="true" />
            </GlassIconButton>
          )
        }
      />
      {testSlot}
      <main className="flex flex-col gap-5 px-2.5 pb-4 pt-3">
        <DirectionSegmentedControl
          label="行駛方向"
          value={dir}
          onChange={setDir}
          options={[
            { value: "up", label: dirLabel(r, "up") },
            { value: "down", label: dirLabel(r, "down") },
          ]}
        />
        <h2 id="stops-title" className="sr-only">
          {dirLabel(r, dir)}的停靠站與即時位置
        </h2>
        <StationListWithProgress
          stops={stops}
          spots={spots}
          departure={dir === "up" ? departureOf(r, c, now) : undefined}
          subOf={sub}
          turnIndex={dir === "up" ? stops.length - 1 : 0}
          labelledBy="stops-title"
        />
        <p className="px-1.5 text-xs leading-[1.5] text-text-secondary">
          {!c.isClosed && c.later.length > 0 && (
            <span className="block tnum">
              行政大樓後續班次：<span className="font-medium text-text-primary">{c.later.join("、")}</span>
            </span>
          )}
          {mine.length ? "即時位置約有 1 分鐘延遲，僅供參考。" : c.isClosed ? "目前沒有車在路線上。" : "目前沒有即時車輛位置，請依班表候車。"}
        </p>

        {info && (
          <div className="flex scroll-mt-4 flex-col gap-3 px-1.5" id="route-info">
            <SectionTitle>路線資訊</SectionTitle>
            <BusRouteInfo r={info} now={now} live headingLevel={3} />
          </div>
        )}
      </main>
    </>
  );
}
