// 開發用檢視頁（admin.html）：獨立入口，正式頁（index.html）不含這裡的任何程式
import { createRoot } from "react-dom/client";
import "./admin.css";
import { Admin } from "./Admin";

createRoot(document.getElementById("root")!).render(<Admin />);
