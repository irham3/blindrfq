import { useId, useState, type InvalidEvent } from "react";

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Throws a message fit to show when the text cannot be used. */
  check: (value: string) => unknown;
  /** A taller field across the whole form, for a list. */
  list?: boolean;
  disabled?: boolean;
}

function problemWith(value: string, check: Props["check"]): string {
  if (value.trim() === "") return "Fill this in";
  try {
    check(value);
    return "";
  } catch (error) {
    return error instanceof Error ? error.message : "This cannot be used";
  }
}

/** A labelled field that says what is wrong right under itself, once the visitor has left it. */
export function Field({ label, value, onChange, check, list = false, disabled }: Props) {
  const id = useId();
  const [left, setLeft] = useState(false);
  const problem = problemWith(value, check);
  const shown = left && problem !== "";
  /** The form was sent with a problem in it: say so here instead of in the browser's own bubble, and go to the first one. */
  function refuse(event: InvalidEvent<HTMLInputElement | HTMLTextAreaElement>) {
    event.preventDefault();
    setLeft(true);
    const field = event.currentTarget;
    if (field.form?.querySelector(":invalid:not(fieldset)") === field) field.focus();
  }

  const shared = {
    id,
    value,
    disabled,
    autoComplete: "off",
    "aria-invalid": shown,
    "aria-describedby": shown ? `${id}-problem` : undefined,
    onBlur: () => setLeft(true),
    onInvalid: refuse,
    // Stops the form from being sent.
    ref: (field: HTMLInputElement | HTMLTextAreaElement | null) => field?.setCustomValidity(problem),
  };
  return (
    <div className={list ? "field full" : "field"}>
      <label htmlFor={id}>{label}</label>
      {list ? (
        <textarea {...shared} rows={3} placeholder="0x" spellCheck={false} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <input {...shared} inputMode="decimal" onChange={(event) => onChange(event.target.value)} />
      )}
      {shown && (
        <span id={`${id}-problem`} className="failed" role="alert">
          {problem}
        </span>
      )}
    </div>
  );
}
