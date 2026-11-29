import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./globals.css";
import "./office.css";
import Home from "./page";
import { COMPANY } from "../company.config";

document.title = COMPANY.pageTitle;
document.querySelector('meta[name="description"]')?.setAttribute("content", COMPANY.description);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Home />
  </StrictMode>,
);

// 오프라인에서도 열리도록 서비스 워커를 등록해요 (빌드한 사이트에서만)
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js"));
}
