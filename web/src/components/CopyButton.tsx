import { useState } from "react";

/** Copies text, and says so on the button. When the browser refuses, it shows the text to copy by hand. */
export function CopyButton({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState<"idle" | "copied" | "refused">("idle");
  return (
    <>
      <button type="button" className="btn dark" onClick={() => navigator.clipboard.writeText(text).then(() => setState("copied"), () => setState("refused"))}>
        <span aria-live="polite">{state === "copied" ? "Copied" : label}</span>
      </button>
      {state === "refused" && <code className="by-hand">{text}</code>}
    </>
  );
}
