import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/mona-sans/wght.css";
import "@fontsource-variable/geist-mono/wght.css";
import "./styles.css";
import "./desk.css";
import { AppPage } from "./AppPage";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");

createRoot(root).render(
  <StrictMode>
    <AppPage />
  </StrictMode>,
);
