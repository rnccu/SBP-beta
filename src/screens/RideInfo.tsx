// 乘車資訊：收費、搭乘對象、停駛、補班日（沿用 busRouteInfo 的卡片與列樣式）
import { Fragment, type ReactNode } from "react";
import { BusNavigationHeader } from "@/components/bus/BusNavigationHeader";
import { Phr } from "@/components/bus/Phr";

const RIDE: { k: string; body: ReactNode }[] = [
  {
    k: "收費",
    body: (
      <>
        <span className="block text-[30px] font-bold leading-tight text-text-primary tnum">2 元</span>
        <Phr text="教職員工憑證免費搭乘。" />
      </>
    ),
  },
  { k: "搭乘對象", body: <Phr text="本校學生、教職員工、退休人員及校友。目前暫不提供本校師生及教職員工以外之民眾搭乘。" /> },
  {
    k: "停駛",
    body: (
      <ul className="grid list-none gap-1">
        <li><Phr text="天然災害（如颱風）地方政府宣布停班時，校園接駁公車停止行駛。" /></li>
        <li><Phr text="農曆春節假期暫停服務；寒暑假另行公告。" /></li>
      </ul>
    ),
  },
  { k: "補班日", body: <Phr text="遇行政院人事行政總處補行上班日，依平常上課日班表行駛。" /> },
];

export function RideInfo({ onBack, testSlot }: { onBack: () => void; testSlot?: ReactNode }) {
  return (
    <>
      <BusNavigationHeader title="乘車資訊" onBack={onBack} />
      {testSlot}
      <main className="flex select-text flex-col gap-3 px-4 pb-4 pt-3">
        <dl className="numo-card grid gap-3 px-5 py-5">
          {RIDE.map((r, i) => (
            <Fragment key={r.k}>
              {i > 0 && <div aria-hidden="true" className="numo-divider" />}
              <div className="grid gap-1">
                <dt className="text-sm font-bold leading-[1.5] text-text-primary">{r.k}</dt>
                <dd className="text-sm leading-[1.5] text-text-secondary">{r.body}</dd>
              </div>
            </Fragment>
          ))}
        </dl>
        <p className="px-0.5 text-xs text-text-secondary">資料來源：總務處事務組</p>
      </main>
    </>
  );
}
