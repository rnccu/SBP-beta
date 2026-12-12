import { describe, expect, it } from "vitest";
import { BUS_DATA, type Dir } from "./data";
import { STOP, mergeGps, mockLive, parseLive, type BusData, type BusEvent, type LiveBus } from "./live";
import { buildVehicles, parkedBuses, routeVehicles, withParked } from "./components/bus/vehicles";
import { compute, toMins } from "./logic";
import { groupSpots, marksOf } from "./components/bus/realtime";

const NOW = Date.parse("2026-12-11T10:00:00+08:00");
const ago = (s: number) => new Date(NOW - s * 1000 + 8 * 3600e3).toISOString().slice(0, 19).replace("T", " ");
const idOf = (no: string, dir: Dir, name: string) => String([...STOP].find(([, s]) => s.no === no && s.dir === dir && s.name === name)![0]);
const gps = (o: Partial<BusData> = {}): BusData => ({ BusID: "A", DutyStatus: "1", BusStatus: "0", DataTime: ago(10), ...o });
const ev = (stop: string, o: Partial<BusEvent> = {}): BusEvent => ({ BusID: "A", StopID: stop, CarOnStop: "1", DataTime: ago(20), ...o });
const parse = (g: BusData, e: BusEvent) => parseLive([g], [e], NOW);
const [, r2, r3] = BUS_DATA.weekday;

it("站牌對照表的站名都在 data.ts 的路線裡", () => {
  const all = [...BUS_DATA.weekday, ...BUS_DATA.weekend];
  for (const [id, s] of STOP) expect(all.some((r) => r.no === s.no && (s.dir === "up" ? r.stops : r.down).includes(s.name)), `${id} ${s.name}`).toBe(true);
});

describe("每台車的篩選", () => {
  const up = idOf("3", "up", "百年樓");
  const down = idOf("3", "down", "百年樓");
  it("保留正常的車", () => expect(parse(gps(), ev(up))).toEqual([{ no: "3", dir: "up", stop: "百年樓", onStop: true }]));
  it("丟掉非營運、離線、其他路線", () => {
    expect(parse(gps({ BusStatus: "99" }), ev(up))).toEqual([]);
    expect(parse(gps({ DataTime: ago(181) }), ev(up))).toEqual([]);
    expect(parse(gps(), ev("1"))).toEqual([]);
  });
  it("停靠不設期限，離站 10 分鐘過期", () => {
    expect(parse(gps(), ev(up, { DataTime: ago(3600) }))).toHaveLength(1);
    expect(parse(gps(), ev(up, { CarOnStop: "0", DataTime: ago(599) }))).toHaveLength(1);
    expect(parse(gps(), ev(up, { CarOnStop: "0", DataTime: ago(601) }))).toEqual([]);
  });
  it("收班車：返程畫完、去程不畫（末班車會遇到）", () => {
    expect(parse(gps({ DutyStatus: "2" }), ev(down))).toHaveLength(1);
    expect(parse(gps({ DutyStatus: "2" }), ev(up))).toEqual([]);
  });
  it("GPS 漏列時沿用上一輪", () => {
    const memory = new Map<string, BusData>();
    mergeGps(memory, [gps()]);
    expect(mergeGps(memory, [])).toHaveLength(1);
  });
});

describe("車輛模型", () => {
  const bus = (dir: Dir, stop: string, onStop: boolean): LiveBus => ({ no: "3", dir, stop, onStop });
  it("停在折返站：兩個方向都畫，只算一台", () => {
    const v = routeVehicles(r3, [bus("up", r3.turn, true)]);
    expect(v.spots).toEqual({ up: [{ at: r3.stops.length - 1, onStop: true }], down: [{ at: 0, onStop: true }] });
    expect(v.count).toBe(1);
  });
  it("離開折返站：只在返程，預設看返程", () => {
    const v = routeVehicles(r3, [bus("up", r3.turn, false)]);
    expect(v.spots).toEqual({ up: [], down: [{ at: 0, onStop: false }] });
    expect(v.dir).toBe("down");
  });
  it("離開返程終點不畫", () => expect(routeVehicles(r3, [bus("down", "行政大樓", false)]).count).toBe(0));
  it("推定停在起站的車會畫，但不算行駛中", () => {
    const now = toMins("10:18");
    const computed = [{ r: r2, c: compute(r2, false, now) }];
    const v = buildVehicles([r2], withParked(computed, []))["2"];
    expect(v.spots.up).toEqual([{ at: 0, onStop: true }]);
    expect(v.count).toBe(0);
    expect(parkedBuses(computed, [{ no: "2", dir: "up", stop: "行政大樓", onStop: true }])).toEqual([]);
  });
  it("模擬資料每一分鐘都畫得出來", () => {
    for (let t = 0; t < 60; t++) for (const b of mockLive([r3], t)) expect(STOP.size && routeVehicles(r3, [b]).count).toBe(1);
  });
});

it("站點標示：停靠中 > 進站中 > 將進站", () => {
  expect(marksOf(5, [{ at: 0, onStop: true }, { at: 1, onStop: false }])).toEqual(["stop", "soon", "arriving", "soon"]);
  expect(groupSpots([{ at: 1, onStop: true }, { at: 1, onStop: true }])).toEqual([{ at: 1, onStop: true, count: 2 }]);
});
