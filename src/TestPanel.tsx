import { Button } from "@/components/ui/button";
import { Group } from "@/components/ui/group";
import { Input } from "@/components/ui/input";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { fmt } from "./logic";

export type Override = { on: boolean; mins: number; weekend: boolean };

const DAYS = [
  { value: "weekday", label: "平日" },
  { value: "weekend", label: "假日" },
];

// 測試版用：把 TEST_MODE 設為 true，或在網址加 ?test
export function TestPanel({
  override, now, isWeekend, onChange,
}: { override: Override; now: number; isWeekend: boolean; onChange: (o: Override) => void }) {
  const set = (mins?: number, weekend?: boolean) =>
    onChange({
      on: true,
      mins: mins === undefined ? now : Math.min(1439, Math.max(0, mins)),
      weekend: weekend === undefined ? isWeekend : weekend,
    });

  return (
    <section aria-label="測試模式" className="mx-5 mb-8 grid gap-3 rounded-lg border border-dashed border-input p-4">
      <div className="flex items-center justify-between gap-3">
        <span className="grid">
          <b className="font-bold">測試模式</b>
          <span className="text-[13px] text-muted-foreground">即時位置為模擬資料</span>
        </span>
        <Button
          variant={override.on ? "outline" : "default"}
          size="sm"
          onClick={() => onChange({ ...override, on: false })}
        >
          回到現在時間
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          type="time"
          aria-label="測試時間"
          className="w-32 font-sans tnum"
          value={fmt(now)}
          onChange={(e) => {
            const v = (e.target as HTMLInputElement).value;
            if (!v) return;
            const [h, m] = v.split(":").map(Number);
            set(h * 60 + m);
          }}
        />
        <Select
          items={DAYS}
          value={isWeekend ? "weekend" : "weekday"}
          onValueChange={(v) => set(undefined, v === "weekend")}
        >
          <SelectTrigger className="w-24" aria-label="測試日別">
            <SelectValue />
          </SelectTrigger>
          <SelectPopup>
            {DAYS.map((d) => (
              <SelectItem key={d.value} value={d.value}>
                {d.label}
              </SelectItem>
            ))}
          </SelectPopup>
        </Select>
        <Group aria-label="調整分鐘">
          {[-10, -1, 1, 10].map((s) => (
            <Button
              key={s}
              variant="outline"
              className="font-sans tnum"
              aria-label={`${s > 0 ? "前進" : "倒退"} ${Math.abs(s)} 分鐘`}
              onClick={() => set(now + s)}
            >
              {s > 0 ? `+${s}` : `−${-s}`}
            </Button>
          ))}
        </Group>
      </div>
      <Slider
        min={360}
        max={1439}
        value={now}
        onValueChange={(v) => set(v as number)}
        getAriaLabel={() => "拖曳調整測試時間"}
      />
    </section>
  );
}
