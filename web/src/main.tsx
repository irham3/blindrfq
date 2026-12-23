import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/hepta-slab/wght.css";
import "@fontsource-variable/hanken-grotesk/wght.css";
import "lenis/dist/lenis.css";
import "./styles.css";
import { Page } from "./Page";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");

createRoot(root).render(
  <StrictMode>
    <Page />
  </StrictMode>,
);
