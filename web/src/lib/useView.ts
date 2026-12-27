import { useSyncExternalStore } from "react";
import { viewIn, type View } from "./routes";

function subscribe(changed: () => void) {
  addEventListener("hashchange", changed);
  return () => removeEventListener("hashchange", changed);
}

/** The view named by the address bar. */
export const useView = (): View => useSyncExternalStore(subscribe, () => viewIn(location.hash));
