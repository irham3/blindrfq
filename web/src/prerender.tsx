import { renderToString } from "react-dom/server";
import { Page } from "./Page";

/** The page as HTML, so its text is readable without JavaScript. Used by vite.config.ts at build time. */
export const html = () => renderToString(<Page />);
