import { useEffect, useState } from "react";

/** Current Unix time in seconds, refreshed often enough for minute countdowns. */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now() / 1000);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now() / 1000), 5000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}
