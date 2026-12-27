import { useState } from "react";

/** Copies text, and says so on the button. When the browser refuses, it shows the text to copy by hand. */
export function CopyButton({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState<"idle" | "copied" | "refused">("idle");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch (error) {
      console.warn("The browser refused to copy", error);
      setState("refused");
    }
  }
  return (
    <>
      <button type="button" className="btn dark" onClick={() => void copy()}>
        <span aria-live="polite">{state === "copied" ? "Copied" : label}</span>
      </button>
      {state === "refused" && <code className="by-hand">{text}</code>}
    </>
  );
}
