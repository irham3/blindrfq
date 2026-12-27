import { useEffect, useState } from "react";

const PATIENCE = 12_000;

/** Render while something is pending. Zama's SDK repeats a refused call for a long time without a word. */
export function Slow({ wallet = false }: { wallet?: boolean }) {
  const [late, setLate] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), PATIENCE);
    return () => clearTimeout(timer);
  }, []);
  if (!late) return null;
  return (
    <span className="slow">
      {wallet ? "If no window opened, click your wallet's icon. The request waits there." : "Slower than usual. The servers may be busy, still trying."}
    </span>
  );
}
