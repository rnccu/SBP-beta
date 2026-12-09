// 路線班表卡（Figma busRouteInfo 1:1713）：服務時間、班距、說明、發車時刻表。
// 同一張卡用在兩個地方：
//   路線頁：沒有標題、不列停靠站（頁面上方已有即時的停靠站清單）
//   班表與規定頁：有路線圓牌標題（連到路線頁），並用一行列出上山／下山停靠站
// 起訖站、「不可坐過折返站」不再每張卡各寫一次：前者看停靠站就知道，後者放進共通規定。
import { Fragment, type ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import type { Info } from "@/data";
import { timesOf } from "@/logic";
import { Phr } from "./Phr";
import { DepartureSchedule } from "./DepartureSchedule";
import { RouteBadge } from "./RouteBadge";
import { routeHref } from "./model";
import { routeTitle } from "./realtime";

function InfoRow({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className="grid gap-1">
      <dt className="text-sm font-bold leading-[1.5] text-text-primary">{k}</dt>
      <dd className="text-sm leading-[1.5] text-text-secondary">{children}</dd>
    </div>
  );
}

/** 停靠站一行：行政大樓 › 百年樓 › …，折返站標粗 */
function StopLine({ stops, turn }: { stops: string[]; turn: string }) {
  return (
    <>
      {stops.map((s, i) => (
        <Fragment key={i}>
          {i > 0 && <span aria-hidden="true"> › </span>}
          <span className={s === turn ? "whitespace-nowrap font-bold text-text-primary" : "whitespace-nowrap"}>{s}</span>
          {i < stops.length - 1 && <span className="sr-only">、</span>}
        </Fragment>
      ))}
    </>
  );
}

type Props = {
  r: Info;
  now: number;
  /** 看的是今天的班表：標出下一班與已過的班次 */
  live: boolean;
  /** 班表與規定頁：顯示路線標題與停靠站 */
  overview?: boolean;
};

export function BusRouteInfo({ r, now, live, overview }: Props) {
  const rows: { k: string; body: ReactNode }[] = [
    {
      k: "服務時間",
      body: (
        <>
          <span className="whitespace-nowrap">{r.days}</span> <span className="whitespace-nowrap tnum">{r.hours[0]}–{r.hours[1]}</span>
        </>
      ),
    },
  ];
  if (overview)
    rows.push({
      k: "停靠站",
      body: (
        <>
          {r.path.map(([dir, stops]) => (
            <span key={dir} className="block">
              <span className="me-1.5 text-xs text-text-tertiary">{dir}</span>
              <StopLine stops={stops} turn={r.turn} />
            </span>
          ))}
        </>
      ),
    });
  if (r.freq) rows.push({ k: "發車班距", body: r.freq.map(([k, v]) => <span key={k} className="block">{k}：{v}</span>) });
  if (r.freqNote) rows.push({ k: "晚間班距", body: r.freqNote.map((f) => <span key={f} className="block"><Phr text={f} /></span>) });
  if (r.note) rows.push({ k: "說明", body: <Phr text={r.note} /> });

  const title = routeTitle(r);
  return (
    <section aria-label={overview ? undefined : `${title}班表`} aria-labelledby={overview ? `info-${r.id}` : undefined} className="numo-card grid gap-3 px-5 py-5">
      {overview && (
        <a href={routeHref(r.no)} className="-mx-1 flex items-center gap-3 rounded-2xl px-1 outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <RouteBadge no={r.no} />
          <h3 id={`info-${r.id}`} className="flex-1 text-title3 text-text-primary">
            {title}
          </h3>
          <span className="flex items-center text-xs font-medium text-text-secondary">
            即時動態
            <ChevronRight className="size-4" aria-hidden="true" />
          </span>
        </a>
      )}
      <dl className="grid gap-3">
        {rows.map((row, i) => (
          <Fragment key={row.k}>
            {(i > 0 || overview) && <div aria-hidden="true" className="numo-divider" />}
            <InfoRow k={row.k}>{row.body}</InfoRow>
          </Fragment>
        ))}
        <div aria-hidden="true" className="numo-divider" />
        <div className="grid gap-2">
          <dt className="text-sm font-bold leading-[1.5] text-text-primary">{r.peaks ? "發車時刻" : "行政大樓發車時刻"}</dt>
          <dd>
            <DepartureSchedule
              times={r.timesFrom ? timesOf(r.timesFrom) : undefined}
              hours={r.hours}
              peaks={r.peaks}
              freq={r.freq}
              now={now}
              live={live}
            />
          </dd>
        </div>
      </dl>
    </section>
  );
}
