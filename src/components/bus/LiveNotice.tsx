// 抓不到即時位置時的說明。沒有這張卡，「抓不到」和「路上沒有車」看起來一模一樣。
import type { Live } from "@/live";

export function LiveNotice({ status }: { status: Live["status"] }) {
  return (
    <div role="status" className="empty:hidden">
      {status === "error" && (
        <p className="numo-card px-5 py-3 text-sm leading-[1.5] text-text-secondary">
          <span className="font-bold text-text-primary">暫時抓不到即時位置</span>，請先看發車時間。
        </p>
      )}
    </div>
  );
}
