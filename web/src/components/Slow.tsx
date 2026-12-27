import { useEffect, useState } from "react";

const PATIENCE = 12_000;

/** Render while something is pending. The Zama SDK retries a busy server for over a minute without a word. */
export function Slow() {
  const [late, setLate] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), PATIENCE);
    return () => clearTimeout(timer);
  }, []);
  return late && <span className="slow">Slower than usual. The servers may be busy, still trying.</span>;
}
