// Figma busNavigationHeader（1:1558）：左右兩顆 52px 圓形玻璃按鈕，中間標題
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";

type Props = {
  title: string;
  /** 有值才顯示返回鈕 */
  onBack?: () => void;
  /** 右側按鈕（例如資訊）；沒有就留空位讓標題置中 */
  action?: ReactNode;
};

export function BusNavigationHeader({ title, onBack, action }: Props) {
  return (
    <header className="grid grid-cols-[52px_1fr_52px] items-center gap-2 px-4 pt-4">
      {onBack ? (
        <button type="button" onClick={onBack} className="glass-button cursor-pointer" aria-label="返回">
          <ChevronLeft className="size-6" strokeWidth={2.5} aria-hidden="true" />
        </button>
      ) : (
        <span />
      )}
      <h1 className="text-center text-title3 text-text-secondary">{title}</h1>
      {action ?? <span />}
    </header>
  );
}

export function GlassIconButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="glass-button cursor-pointer" aria-label={label}>
      {children}
    </button>
  );
}
