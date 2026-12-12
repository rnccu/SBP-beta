// 瀏覽器封鎖儲存空間時，光是讀 localStorage／sessionStorage 這個屬性就會丟錯，所以一律經過這裡。
// 讀不到回傳 null、寫不進去就只在這次有效，頁面照常運作。
type Area = "localStorage" | "sessionStorage";

export function readStore(area: Area, key: string): string | null {
  try {
    return globalThis[area].getItem(key);
  } catch {
    return null;
  }
}

export function writeStore(area: Area, key: string, value: string) {
  try {
    globalThis[area].setItem(key, value);
  } catch {
    /* 無痕模式或封鎖儲存空間 */
  }
}
