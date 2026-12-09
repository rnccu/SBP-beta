// 班次資訊：平日／假日切換＋各路線的 busRouteInfo 卡（Figma 沒有獨立畫面，由 busRouteInfo 與 directionSegmentedControl 組成）
import type { ReactNode } from "react";
import { BusNavigationHeader } from "@/components/bus/BusNavigationHeader";
import { BusRouteInfo } from "@/components/bus/BusRouteInfo";
import { DirectionSegmentedControl } from "@/components/bus/DirectionSegmentedControl";
import { Phr } from "@/components/bus/Phr";
import { HOLI, INFO, INFO_WK, MODE_NOTE, SOURCE_URL } from "@/data";

export type Mode = "weekday" | "weekend";

type Props = {
  mode: Mode;
  today: Mode;
  onMode: (m: Mode) => void;
  now: number;
  onBack: () => void;
  testSlot?: ReactNode;
};

export function ScheduleInfo({ mode, today, onMode, now, onBack, testSlot }: Props) {
  const list = mode === "weekend" ? INFO_WK : INFO;
  return (
    <>
      <BusNavigationHeader title="班次資訊" onBack={onBack} />
      {testSlot}
      <main className="flex select-text flex-col gap-5 px-4 pb-4 pt-3">
        <DirectionSegmentedControl
          label="班表"
          value={mode}
          onChange={onMode}
          options={[
            { value: "weekday", label: "平日" },
            { value: "weekend", label: "假日" },
          ]}
        />
        <p className="px-0.5 text-sm leading-[1.5] text-text-secondary">
          {mode === "weekend" ? HOLI : "星期一至五上課日"}
          {MODE_NOTE[mode] && (
            <>
              。<Phr text={MODE_NOTE[mode]} />
            </>
          )}
        </p>
        {list.map((r) => (
          <BusRouteInfo key={r.id} r={r} now={now} live={mode === today} />
        ))}
        <div className="grid gap-1 px-0.5 text-xs leading-[1.5] text-text-secondary">
          <p>
            資料來源：
            <a className="font-medium text-text-primary underline underline-offset-4" href={SOURCE_URL} target="_blank" rel="noopener">
              總務處公告（115-1）<span className="sr-only">（另開新視窗）</span>
            </a>
          </p>
          <p>
            即時位置：
            <a className="font-medium text-text-primary underline underline-offset-4" href="https://data.taipei/" target="_blank" rel="noopener">
              臺北市公車動態資訊（開放資料）<span className="sr-only">（另開新視窗）</span>
            </a>
            ，約有 1 分鐘延遲，僅供參考。
          </p>
        </div>
      </main>
    </>
  );
}
