import { expect, it } from "vitest";
import { locateConstants } from "./constants";

it("常數表的每一項都找得到原始碼", () => {
  expect(locateConstants().filter((c) => c.line === 0)).toEqual([]);
});
