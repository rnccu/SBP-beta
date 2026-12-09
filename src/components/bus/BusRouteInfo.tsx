// Figma busRouteInfo（1:1713）：路線資訊卡。服務時間、起訖站、行駛路線、發車班距、發車時刻表
import { Fragment, type ReactNode } from "react";
import type { Info } from "@/data";
import { timesOf } from "@/logic";
import { Phr } from "./Phr";
import { DepartureSchedule } from "./DepartureSchedule";
import { routeTitle } from "./realtime";

function InfoRow({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className="grid gap-1">
      <dt className="text-sm font-bold leading-[1.5] text-text-primary">{k}</dt>
      <dd className="text-sm leading-[1.5] text-text-secondary">{children}</dd>
    </div>
  );
}

export function BusRouteInfo({ r, now, live, id, headingLevel = 2 }: { r: Info; now: number; live: boolean; id?: string; headingLevel?: 2 | 3 }) {
  const H = headingLevel === 2 ? "h2" : "h3";
  const loop = [...r.path[0][1], ...r.path[1][1].slice(1)];
  const rows: { k: string; body: ReactNode }[] = [
    {
      k: "服務時間",
      body: (
        <>
          <span className="whitespace-nowrap">{r.days}</span> <span className="whitespace-nowrap tnum">{r.hours[0]}–{r.hours[1]}</span>
        </>
      ),
    },
    { k: "起訖站", body: `${r.ends[0]} - ${r.ends[1]}` },
    {
      k: "行駛路線",
      body: (
        <>
          {loop.map((s, i) => (
            <Fragment key={i}>
              {i > 0 && " - "}
              <span className={s === r.turn ? "whitespace-nowrap font-bold text-text-primary" : "whitespace-nowrap"}>{s}</span>
              {s === r.turn && <span className="sr-only">（折返站）</span>}
            </Fragment>
          ))}
          <span className="mt-1 block font-medium text-text-primary">不可坐過折返站（{r.turn}）。</span>
        </>
      ),
    },
  ];
  if (r.freq) rows.push({ k: "行政大樓發車班距", body: r.freq.map(([k, v]) => <span key={k} className="block">{k}：{v}</span>) });
  if (r.freqNote) rows.push({ k: "晚間班距", body: r.freqNote.map((f) => <span key={f} className="block"><Phr text={f} /></span>) });
  if (r.note) rows.push({ k: "說明", body: <Phr text={r.note} /> });

  return (
    <section id={id} aria-labelledby={`${id ?? r.id}-title`} className="numo-card grid gap-3 px-5 py-5">
      <H id={`${id ?? r.id}-title`} className="text-title3 text-text-primary">
        {routeTitle(r)}
      </H>
      <dl className="grid gap-3">
        {rows.map((row, i) => (
          <Fragment key={row.k}>
            {i > 0 && <div aria-hidden="true" className="numo-divider" />}
            <InfoRow k={row.k}>{row.body}</InfoRow>
          </Fragment>
        ))}
        <div aria-hidden="true" className="numo-divider" />
        <div className="grid gap-2">
          <dt className="text-sm font-bold leading-[1.5] text-text-primary">{r.peaks ? "發車時刻表" : "行政大樓發車時刻表"}</dt>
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
