import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { Polish1 } from "./drafts/Polish1";
import "./styles.css";
import { followTheme } from "./theme";

followTheme();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {/* 草稿頁：修正建議第一輪的方案，批准後實作時刪掉 */}
    {new URLSearchParams(location.search).get("draft") === "polish-1" ? <Polish1 /> : <App />}
  </StrictMode>,
);
