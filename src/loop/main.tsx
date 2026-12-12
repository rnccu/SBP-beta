// 環線版測試頁（loop.html）：獨立入口，正式頁（index.html）不含這裡的程式
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@/styles.css";
import { followTheme } from "@/theme";
import { LoopPage } from "./LoopPage";

followTheme();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LoopPage />
  </StrictMode>,
);
