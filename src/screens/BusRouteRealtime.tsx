// 路線頁（Figma busRouteOneRealtime／Two／Three）：一條路線的全部。
//   上：這條路線現在的車（停靠站清單＋即時位置），第一站旁是下一班、站名下是排隊位置
//   下：這條路線的班表卡（與「班表與規定」頁同一張，只是不重複列停靠站）
// 今天不行駛的路線（假日 1 路）也有這一頁：說明今天不行駛，下面照樣給它行駛日的班表。
import { Info, ChevronRight } from "lucide-react";
import { useState, type ReactNode } from "react";
import { BusNavigationHeader, GlassIconButton } from "@/components/bus/BusNavigationHeader";
import { BusRouteInfo } from "@/components/bus/BusRouteInfo";
import { SectionTitle } from "@/components/bus/BusRouteList";
import { DirectionSegmentedControl } from "@/components/bus/DirectionSegmentedControl";
import { StationListWithProgress } from "@/components/bus/StationListWithProgress";
import { routeOn, routeStatus } from "@/components/bus/model";
import { defaultDir, dirLabel, routeTitle, spotsOf, stopsOf, type Dir } from "@/components/bus/realtime";
import type { Route } from "@/data";
import type { Computed } from "@/logic";
import type { LiveBus } from "@/live";

type Props = {
  no: string;
  /** 今天有行駛時的資料；今天不行駛就是 undefined */
  today?: { r: Route; c: Computed };
  now: number;
  isWeekend: boolean;
  buses: LiveBus[] | null;
  onBack: () => void;
  testSlot?: ReactNode;
  /** 寬螢幕首頁右欄：不要頁首，即時和班表在夠寬時左右並排 */
  embedded?: boolean;
};

export function BusRouteRealtime({ no, today, now, isWeekend, buses, onBack, testSlot, embedded }: Props) {
  const title = routeTitle({ no });
  // 班表卡：今天有行駛就給今天的，否則給另一種日子的
  const sched = routeOn(no, isWeekend) ?? routeOn(no, !isWeekend);
  const scrollToInfo = () => document.getElementById("route-info")?.scrollIntoView({ behavior: "smooth" });

  const notice = (
    <p role="status" className="numo-card mx-1.5 px-5 py-4 text-sm leading-[1.6] text-text-secondary">
      <span className="block text-title3 text-text-primary">{isWeekend ? "假日" : "平日"}不行駛</span>
      {sched && `${sched.info.days} ${sched.info.hours[0]}–${sched.info.hours[1]} 行駛，班表如下。`}
    </p>
  );
  const info = sched && (
    <>
      <BusRouteInfo r={sched.info} now={now} live={!!today} />
      <a
        href="#info"
        className="flex items-center justify-between rounded-2xl px-1 py-2 text-sm font-medium text-text-secondary outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {isWeekend ? "平日" : "假日"}班表、收費與搭乘規定
        <ChevronRight className="size-4" aria-hidden="true" />
      </a>
    </>
  );

  if (embedded) {
    return (
      <section aria-labelledby="selected-title" className="flex flex-col gap-3">
        <SectionTitle id="selected-title">{title}</SectionTitle>
        <div className="grid items-start gap-5 min-[1200px]:grid-cols-2">
          <div className="flex flex-col gap-4">{today ? <Live today={today} now={now} buses={buses} /> : notice}</div>
          {sched && <div className="flex flex-col gap-3">{info}</div>}
        </div>
      </section>
    );
  }

  return (
    <>
      <BusNavigationHeader
        title={title}
        onBack={onBack}
        action={
          sched && (
            <GlassIconButton label={`${title}班表`} onClick={scrollToInfo}>
              <Info className="size-6" strokeWidth={2} aria-hidden="true" />
            </GlassIconButton>
          )
        }
      />
      {testSlot}
      <main className="flex flex-col gap-5 px-2.5 pb-4 pt-3">
        {today ? (
          <Live today={today} now={now} buses={buses} />
        ) : (
          notice
        )}

        {sched && (
          <div className="flex scroll-mt-4 flex-col gap-3 px-1.5" id="route-info">
            <SectionTitle>班表</SectionTitle>
            {info}
          </div>
        )}
      </main>
    </>
  );
}

function Live({ today: { r, c }, now, buses }: { today: { r: Route; c: Computed }; now: number; buses: LiveBus[] | null }) {
  const mine = buses?.filter((b) => b.no === r.no) ?? [];
  const [dir, setDir] = useState<Dir>(() => defaultDir(r, buses));
  const stops = stopsOf(r, dir);
  const spots = spotsOf(r, dir, mine);
  const st = routeStatus(r, c, now);

  const sub = (i: number) => {
    if (dir !== "up" || i !== 0 || !st.running) return null;
    return <span className="truncate text-xs text-text-secondary">排{c.queue}</span>;
  };

  return (
    <>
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
        departure={dir === "up" ? { big: st.big, small: st.small, sr: st.running ? "下一班 " : undefined } : undefined}
        subOf={sub}
        turnIndex={dir === "up" ? stops.length - 1 : 0}
        labelledBy="stops-title"
      />
      <p className="px-1.5 text-xs leading-[1.5] text-text-secondary">
        {st.running && c.later.length > 0 && (
          <span className="block tnum">
            行政大樓後續班次：<span className="font-medium text-text-primary">{c.later.join("、")}</span>
          </span>
        )}
        {mine.length ? "即時位置約有 1 分鐘延遲，僅供參考。" : st.running ? "目前沒有即時車輛位置，請依班表候車。" : "目前沒有車在路線上。"}
      </p>
    </>
  );
}
