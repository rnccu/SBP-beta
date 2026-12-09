# NCCU Shuttle：設計規範

> **figma-redesign 分支：改採 Figma「Open NCCU iOS」風格。** 本節的 token 已取代下方的政大品牌色與襯線字體；下方舊規範保留作對照，版面結構與元件會在下一步依 Figma 重做。所有 token 定義在 `src/styles.css`（原始色票 `--figma-*`，語意變數 `--primary` 等只引用它們）。

## Figma token（目前生效）

### 顏色

| Token | HEX | 工具類 | 對應語意 |
|---|---|---|---|
| primary | #59CC95 | `bg-primary` | 主色（取代政大藍）、ring |
| primary-light | #81EDB9 | `bg-primary-light` | — |
| secondary-surface | #B0DBC7 | `bg-secondary-surface` | secondary、accent |
| surface | #F0F0F0 | `bg-surface` | 頁面背景 background |
| white | #FFFFFF | `bg-white` | card、popover、muted（時刻格底） |
| text-primary | #3E3E3E | `text-text-primary` | foreground、brand-ink、rule-strong |
| text-secondary | #686868 | `text-text-secondary` | muted-foreground |
| text-tertiary | #AEAEAE | `text-text-tertiary` | — |
| placeholder | #CCCCCC | `text-placeholder` | border |
| neutral01 | #616161 | `bg-neutral-01` | — |
| neutral02 | #AEAEB2 | `bg-neutral-02` | input 框線 |
| error | #D76264 | `text-error` | destructive、warning、now（下一班、車輛最靠近的站） |

深色模式：Figma 未定義，`src/theme.ts` 的 `DARK_ENABLED = false` 讓整站固定淺色。

### 圓角

| Token | 值 | 工具類 |
|---|---|---|
| full | 100px | `rounded-full` |
| menu | 16px | `rounded-menu` |
| special | 36px | `rounded-special` |
| sheet-top | 34px | `rounded-t-sheet-top` |
| sheet-bottom | 58px | `rounded-b-sheet-bottom` |

### 陰影

| Token | 值 | 工具類 |
|---|---|---|
| normal | 0 2px 10px -2px #00000040 | `shadow-normal` |
| cta | 2px 4px 10px -4px #00000033 | `shadow-cta` |
| popup | 0 5px 50px -5px #68686840 | `shadow-popup` |
| numo（新擬態） | 7px 6px 7px -6px #00000014, 6px 6px 18px -14px #8787874D, -5px -5px 15px 0 #FCFCFC | `shadow-numo` |
| crater（內凹） | inset 2px 2px 5px -2px #00000040, inset -1px -1px 4px 0 #FFFFFFCC | `shadow-crater` |
| glass | 0 2px 15px -3px #00000033 ＋ backdrop-filter: blur(15px) | `glass` |

### 字體與字級

- 中文 Noto Sans TC、英數 Outfit（`font-sans`，標題 `font-heading` 同一組；不再使用 Crimson Text／Noto Serif TC）

| Token | 規格 | 工具類 |
|---|---|---|
| Title 3 | 700 · 16 / 1.5 | `text-title3` |
| Body 1 | 400 · 16 / 1.5（內文預設） | `text-body1` |
| Body 2 | 400 · 14 / 1.5 | `text-body2` |

### 畫面與元件（依 Figma Open NCCU iOS「校園公車」）

| 畫面 | 網址 | Figma |
|---|---|---|
| 校園公車主畫面 | `#`（首頁） | campusBusHome 1:2623 |
| 路線即時動態 | `#route-1`、`#route-2`、`#route-3`（假日 `#route-2-WK`、`#route-3-WK`） | busRouteOne／Two／ThreeRealtime 1:2665、1:2683、1:2701 |
| 班次資訊 | `#info` | 由 busRouteInfo 1:1713 組成 |
| 乘車資訊 | `#ride` | 沿用 busRouteInfo 卡片樣式 |

元件在 `src/components/bus/`，檔名對應 Figma 元件：BusNavigationHeader、BusRouteList（realtimeBusRow）、BusInfoTags、DirectionSegmentedControl、StationListWithProgress（含 busStatusBar、realtimeBusState、busRouteProgressWithState）、BusTypeIndicator、ArrivalStatus、BusRouteInfo、DepartureSchedule。資料整理在 `realtime.ts`，不改 data／logic／live 的行為。

Figma 有、本版不做：我的動線（個人課表卡）、鬧鐘提醒、即時動態回報（擁擠度）、登入。

---

## 舊規範：政大品牌識別（main 分支）

依據《國立政治大學品牌識別手冊》2025.08 Version 4。所有元件只引用 `src/styles.css` 的變數，不寫死色碼。

## 給誰、做什麼

站在行政大樓站牌前等車的師生，掏出手機要知道：下一班幾點、排左邊還是右邊。

## 顏色（手冊 P26 標準色）

| 名稱 | HEX | 用途 |
|---|---|---|
| 政大藍 | #23417D | 路線編號、有車行駛或即將發車的整列底色、標題 |
| 白 | #FFFFFF | 頁面底色 |
| 暖灰 | #D0CAC2 | 分隔線；22% 淡色（#F5F3F2）作時刻格與分段切換底 |
| 政大紅 | #BE3C32 | 只標示「現在」：時刻格的下一班、目前尖峰時段 |
| 黑 | #000000 | 內文、標籤列粗線 |

衍生色：次要文字 #5E5B57（對白 6.8:1）；深色模式底 #080E1C、藍字 #B2BCD2、紅字 #D0736B。

規則：
- 紅色只出現在「現在」：時刻格的下一班、目前尖峰時段。即時位置（停靠中、進站中、即將進站）與去程／返程一律用藍框，在藍底上反白。
- 不用手冊以外的色相（沒有綠、黃、紫）。
- 深色模式對應手冊 D／E 反白模式：深藍底白字。標題用白，藍色文字（連結、折返站、上山／下山）用 #B2BCD2，色塊（路線編號、有車行駛或即將發車的整列、選中的分頁）維持政大藍 #23417D。
- 文字對比兩種模式都至少 4.5:1，包括「已過」的灰字與未選中的分頁；不用半透明的次要文字色。
- 分隔線在兩種模式的對比相同（約 1.6:1）：淺色用暖灰，深色用白 17% 混深藍底。

## 字體（手冊 P32–33）

- 頁首標題：Crimson Text 700（手冊 P32 襯線字體群的英文字體）
- 區塊標題：Noto Serif TC 700（手冊指定源流明體，無網頁字型服務，依手冊改用相近明體）
- 介面中文：Noto Sans TC 400／500／700
- 數字與英文：Outfit 400／500／600，時刻一律開 `tabular-nums`

## 字級

| 角色 | 規格 |
|---|---|
| 頁首標題 NCCU Shuttle | Crimson Text 700 · 22–28（clamp，隨螢幕寬度）/ 1，政大藍，不斷行 |
| 營運狀態 | Sans 500 · 13–15（clamp），次要文字色，不斷行 |
| 區塊標題 | Serif 700 · 24 |
| 發車時刻 | Outfit 600 · 48 / 1 |
| 收合列時刻 | Outfit 600 · 26 |
| 目的地 | Sans 700 · 18 |
| 內文 | Sans 400 · 16 / 1.6 |
| 小字 | 14 |
| 標籤 | 13 |

## 間距、圓角、層級

- 間距只用 4 / 8 / 12 / 16 / 20 / 24 / 32 / 40（Tailwind 的 1、2、3、4、5、6、8、10），頁面與 coss ui 元件內距都一樣，不用半格（0.5、1.5、2.5、3.5）或 1px 微調。
  - 頁面左右 20；列內上下 16；頁首與「即時班次」之間 8、區塊之間 40。
  - 文字與它的說明、標籤與數值之間 4–8；同組元件之間 8–12。
- 圓角：4（即時位置標籤、時刻格）、6（路線編號、按鈕）、8（測試面板）。
- 不用陰影。層級沿用手冊版面語法：標籤列（中文＋英文小標）下一條黑線，列與列之間暖灰細線，最重要的一列整列上政大藍。

## 元件（coss ui）

Accordion（路線列、班次資訊、乘車資訊）、Tabs（平日／假日；選中的分頁政大藍底白字，不用陰影）、Badge（即時位置、去程／返程、班次資訊的上山／下山）、Button、Input、Select、Slider、Group（測試面板）。

## 標誌

- 頁尾放政大學生會標誌（`src/assets/nccusa-logo-*.png`），旁邊標「政大學生會／NCCUSA」，高 48px。頁首只有「NCCU Shuttle」標題與營運狀態一行。
- 淺色模式用黑字版；深色模式用白字版，NCCU 的 O 保留原本的浪花圖。
- 不使用政大校徽與校名標準字。

## 選取與無障礙

- 整頁預設不可選取（`select-none`），像 App 一樣點按不會反白。「班次資訊」「乘車資訊」展開後的內容可以選取，方便複製電話與規定。
- 標題層級：h1 NCCU Shuttle → h2 區塊標籤 → h3 路線與資訊列 → h4 班次資訊內的各路線，旁白可用標題轉輪跳轉。
- 營運狀態是 `role="status"`，收班時旁白會主動念出。
- 只給視覺看的符號（路線號方塊、–、→、站序數字、色塊圖例）對旁白隱藏，改用 `sr-only` 文字補上「下一班」「至」「已過」「折返站」「另開新視窗」。
- 清單加 `role="list"`，避免 Safari 在 `list-style: none` 時拿掉清單語意。
- 系統開啟「減少動態效果」時，展開收合不做動畫。
