import { renderToString } from "react-dom/server";
import { AppPage } from "./AppPage";
import { Page } from "./Page";

/** The pages as HTML, so their text is readable without JavaScript. Used by vite.config.ts at build time. */
export const pages: Record<string, () => string> = {
  "/index.html": () => renderToString(<Page />),
  "/app.html": () => renderToString(<AppPage />),
};
