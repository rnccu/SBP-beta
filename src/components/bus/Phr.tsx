// 時間、站名、「2 路」這類詞組不拆行，其餘交給瀏覽器的中文斷行（沿用原頁面的 TOKEN 規則）
import { TOKEN, tokens } from "@/logic";

export function Phr({ text }: { text: string }) {
  return (
    <>
      {tokens(text).map((p, i) =>
        TOKEN.test(p) ? (
          <span key={i} className="whitespace-nowrap">
            {p}
          </span>
        ) : (
          p
        ),
      )}
    </>
  );
}
