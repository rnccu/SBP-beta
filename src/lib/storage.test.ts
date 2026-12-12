import { expect, it } from "vitest";
import { readStore, writeStore } from "./storage";

it("瀏覽器封鎖儲存空間時不會丟錯", () => {
  // 封鎖時連讀取 sessionStorage 這個屬性都會丟 SecurityError
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    get() {
      throw new Error("SecurityError");
    },
  });
  expect(readStore("sessionStorage", "k")).toBeNull();
  expect(() => writeStore("sessionStorage", "k", "v")).not.toThrow();
  Reflect.deleteProperty(globalThis, "sessionStorage");
});
