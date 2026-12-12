// 測試面板：網址加 ?test 才會出現。只用瀏覽器原生的表單元件，不為了它讓所有人多下載一套元件庫。
import { fmt, toMins } from "./logic";

export type Override = { on: boolean; mins: number; weekend: boolean };

const control = "h-9 rounded-lg border border-neutral-02 bg-white px-3 text-sm text-text-primary tnum";
const button = `${control} cursor-pointer font-medium`;

export function TestPanel({
  override, now, isWeekend, onChange,
}: { override: Override; now: number; isWeekend: boolean; onChange: (o: Override) => void }) {
  const set = (mins = now, weekend = isWeekend) => onChange({ on: true, mins: Math.min(1439, Math.max(0, mins)), weekend });

  return (
    <section aria-label="測試模式" className="grid gap-3 rounded-lg border border-dashed border-neutral-02 p-4">
      <div className="flex items-center justify-between gap-3">
        <span className="grid">
          <b className="font-bold">測試模式</b>
          <span className="text-[13px] text-text-secondary">即時位置為模擬資料</span>
        </span>
        <button type="button" className={button} onClick={() => onChange({ ...override, on: false })}>
          回到現在時間
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input type="time" aria-label="測試時間" className={control} value={fmt(now)} onChange={(e) => e.target.value && set(toMins(e.target.value))} />
        <select aria-label="測試日別" className={control} value={isWeekend ? "weekend" : "weekday"} onChange={(e) => set(now, e.target.value === "weekend")}>
          <option value="weekday">平日</option>
          <option value="weekend">假日</option>
        </select>
        <span role="group" aria-label="調整分鐘" className="flex gap-1">
          {[-10, -1, 1, 10].map((s) => (
            <button key={s} type="button" className={button} aria-label={`${s > 0 ? "前進" : "倒退"} ${Math.abs(s)} 分鐘`} onClick={() => set(now + s)}>
              {s > 0 ? `+${s}` : `−${-s}`}
            </button>
          ))}
        </span>
      </div>
      <input type="range" min={0} max={1439} value={now} aria-label="拖曳調整測試時間" className="w-full accent-primary" onChange={(e) => set(Number(e.target.value))} />
    </section>
  );
}
