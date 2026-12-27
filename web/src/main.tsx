import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/mona-sans/wght.css";
import "@fontsource-variable/geist-mono/wght.css";
import "lenis/dist/lenis.css";
import "./styles.css";
import { Page } from "./Page";
import { Recover } from "./components/Recover";
import { movedTo } from "./lib/routes";

const moved = movedTo(location);
if (moved) location.replace(moved);

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");

createRoot(root).render(
  <StrictMode>
    <Recover>
      <Page />
    </Recover>
  </StrictMode>,
);
