// 站點路線圖（MVP，#stations）：去程／返程切換＋各站與各路線的即時狀態
import { useState, type ReactNode } from "react";
import { BusNavigationHeader } from "@/components/bus/BusNavigationHeader";
import { DirectionSegmentedControl } from "@/components/bus/DirectionSegmentedControl";
import { StationRouteMatrix, type MatrixVariant } from "@/components/bus/StationRouteMatrix";
import { mergedStops, type Dir } from "@/components/bus/realtime";
import type { Route } from "@/data";
import type { Computed } from "@/logic";
import type { LiveBus } from "@/live";

const params = new URLSearchParams(location.search);
// ?variant=b 切換第二種車輛標示；?dir=down 直接打開返程（比較方案、截圖用）
const VARIANT: MatrixVariant = params.get("variant") === "b" ? "b" : "a";
const INITIAL_DIR: Dir = params.get("dir") === "down" ? "down" : "up";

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
        <StationRouteMatrix routes={computed} stations={stations} dir={dir} buses={buses} variant={VARIANT} />
        <p className="px-0.5 text-xs leading-[1.5] text-text-secondary">點路線圓牌看該路線的停靠站、排隊位置與班表。</p>
      </main>
    </>
  );
}
