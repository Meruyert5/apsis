import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./y2k.css";
import "./almanac.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
