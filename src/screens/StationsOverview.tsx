// 首頁：「現在」——各站的車在哪、該搭哪個方向、各路線幾分後發車。
// 上半是站點路線圖；下半是三條路線的一行摘要（點進路線頁）與「班表與規定」入口。
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Info, LocateFixed } from "lucide-react";
import { BusNavigationHeader, GlassIconButton } from "@/components/bus/BusNavigationHeader";
import { DirectionSegmentedControl } from "@/components/bus/DirectionSegmentedControl";
import { StationRouteMatrix } from "@/components/bus/StationRouteMatrix";
import { BusInfoTag, BusInfoTags } from "@/components/bus/BusInfoTags";
import { BusRouteList, SectionTitle, type BusRouteListItem } from "@/components/bus/BusRouteList";
import { Footer } from "@/components/bus/Footer";
import { RouteBadge } from "@/components/bus/RouteBadge";
import { ROUTE_NOS, routeHref, routeStatus } from "@/components/bus/model";
import { mergedStops, routeTitle, type Dir } from "@/components/bus/realtime";
import type { Route } from "@/data";
import type { Computed } from "@/logic";
import type { LiveBus } from "@/live";
import { STOP_COORDS, dirForStop, getGeoPref, locateOnce, nearestStop } from "@/geo";

const params = new URLSearchParams(location.search);
// ?dir=up／down 指定方向，優先於定位（截圖、討論用）
const DIR_PARAM: Dir | null = params.get("dir") === "down" ? "down" : params.get("dir") === "up" ? "up" : null;
// 測試模式下 ?at=站名 模擬「人在這一站」
const AT_PARAM = params.has("test") ? params.get("at") : null;

type Props = {
  computed: { r: Route; c: Computed }[];
  isWeekend: boolean;
  now: number;
  buses: LiveBus[] | null;
  onGuide: () => void;
  testSlot?: ReactNode;
};

export function StationsOverview({ computed, isWeekend, now, buses, onGuide, testSlot }: Props) {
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
    // 只有在介紹頁（或班表與規定頁）同意過定位才查位置
    else if (getGeoPref() === "on") locateOnce().then((pos) => pick(pos && nearestStop(pos)));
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

  // 三條路線都列出來；今天不行駛的（假日 1 路）也列，點進去看平日班表
  const day = isWeekend ? "假日" : "平日";
  const rows: BusRouteListItem[] = ROUTE_NOS.map((no) => {
    const today = computed.find(({ r }) => r.no === no);
    const st = today ? routeStatus(today.r, today.c, now) : null;
    const live = buses?.filter((b) => b.no === no).length ?? 0;
    const queue = today && st?.running ? today.c.queue : null;
    const title = routeTitle({ no });
    return {
      key: no,
      href: routeHref(no),
      title,
      lead: <RouteBadge no={no} live={live > 0} off={!st?.running} />,
      label: [title, st ? st.sr : `${day}不行駛`, queue && `行政大樓排${queue}`, live > 0 && `${live} 台車行駛中`].filter(Boolean).join("，"),
      tags: (
        <BusInfoTags>
          <BusInfoTag tone={st?.tone ?? "default"}>{st ? st.long : `${day}不行駛`}</BusInfoTag>
          {queue && <BusInfoTag>排{queue}</BusInfoTag>}
          {live > 0 && <BusInfoTag tone="frequency">{live} 台行駛中</BusInfoTag>}
        </BusInfoTags>
      ),
    };
  });

  return (
    <>
      <BusNavigationHeader
        title="校車在哪裡？"
        action={
          <GlassIconButton label="使用說明" onClick={onGuide}>
            <Info className="size-6" strokeWidth={2} aria-hidden="true" />
          </GlassIconButton>
        }
      />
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
        <StationRouteMatrix routes={computed} stations={stations} dir={dir} buses={buses} now={now} />

        <section aria-labelledby="routes-title" className="mt-2 flex flex-col gap-3">
          <SectionTitle id="routes-title">路線</SectionTitle>
          <BusRouteList items={rows} />
        </section>

        <BusRouteList
          items={[
            {
              key: "info",
              href: "#info",
              title: "班表與規定",
              tags: (
                <BusInfoTags>
                  <BusInfoTag>平日・假日時刻</BusInfoTag>
                  <BusInfoTag>收費</BusInfoTag>
                  <BusInfoTag>搭乘對象</BusInfoTag>
                </BusInfoTags>
              ),
            },
          ]}
        />
      </main>
      <Footer />
    </>
  );
}
