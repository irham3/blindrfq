import { useEffect, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { DOOR, PHOTOS, SPLIT, type Side } from "../lib/photo";
import { DOOR_FRAMES, LARGE, PICTURES, type Tone } from "../lib/pictures";
import { prefersStill } from "../lib/motion";
import { BUYERS, YOURS } from "../lib/sale";

/** How far a bid paper moves, in slot units, to vanish through its slot. */
export const PAPER_DROP = 54;

/** The paper that stands in box B when its door is open. */
export interface Card {
  tone: Tone;
  title: string;
  amount: string;
}

interface Props {
  side: Side;
  alt: string;
  /** What each name plate says after its letter: one line in words, or rows of a code. */
  plates: readonly (readonly string[])[];
  card?: Card | undefined;
  /** What is written on each paper before and after it is encrypted. */
  papers?: readonly { amount: string; code: string }[];
  /** Shown large and on its own. */
  large?: boolean;
  /** Text laid over the photo, above and below the cabinet. */
  children?: ReactNode;
}

/** Plays the rendered door frames whenever the door has to open or close. */
function useDoor(tone: Tone | undefined) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const words = useRef<SVGGElement>(null);
  const plate = useRef<SVGGElement>(null);
  const door = useRef({ at: tone ? 1 : 0 });
  const shown = useRef<Tone>(tone ?? "red");
  const frames = useRef<Record<Tone, HTMLImageElement[]>>({ red: [], white: [] });
  /** The still under the frames. It stays closed until the door has swung all the way. */
  const [rest, setRest] = useState(tone);

  useEffect(() => {
    if (prefersStill()) return;
    // The photo is already on screen. The frames only matter once the visitor changes something.
    const load = () => {
      for (const key of ["red", "white"] as const) {
        frames.current[key] = DOOR_FRAMES[key].map((source) => Object.assign(new Image(), { src: source, decoding: "async" }));
      }
    };
    if (document.readyState === "complete") load();
    else addEventListener("load", load, { once: true });
    return () => removeEventListener("load", load);
  }, []);

  useGSAP(
    () => {
      if (!canvas.current) return;
      const pen = canvas.current.getContext("2d");
      const goal = tone ? 1 : 0;
      if (tone) shown.current = tone;
      const set = frames.current[shown.current];
      const ready = set.length > 0 && set.every((frame) => frame.complete && frame.naturalWidth > 0);
      const settle = () => {
        door.current.at = goal;
        setRest(tone);
        gsap.set(words.current, { opacity: goal });
        gsap.set(plate.current, { opacity: 1 - goal });
        gsap.set(canvas.current, { autoAlpha: 0 });
      };
      if (!pen || prefersStill() || door.current.at === goal || !ready) {
        settle();
        return;
      }
      const draw = () => {
        const { at } = door.current;
        const frame = set[Math.min(set.length - 1, Math.round(at * (set.length - 1)))];
        pen.clearRect(0, 0, pen.canvas.width, pen.canvas.height);
        if (frame) pen.drawImage(frame, 0, 0, pen.canvas.width, pen.canvas.height);
        gsap.set(words.current, { opacity: gsap.utils.clamp(0, 1, (at - 0.8) * 5) });
      };
      draw();
      setRest(undefined);
      gsap.set(plate.current, { opacity: 0 });
      gsap.set(canvas.current, { autoAlpha: 1 });
      gsap.to(door.current, { at: goal, duration: tone ? 1 : 0.6, ease: tone ? "power2.inOut" : "power2.in", onUpdate: draw, onComplete: settle, overwrite: true });
    },
    { dependencies: [tone] },
  );
  return { canvas, words, plate, rest };
}

function stills(side: Side, large: boolean, tone: Tone) {
  if (side === "chain") return { closed: PICTURES.chain, open: undefined };
  if (large) return { closed: LARGE.closed, open: LARGE.red };
  return { closed: PICTURES.closed, open: PICTURES[tone] };
}

/** One of the two steel cabinets, with everything that changes drawn onto its photo. */
export function BoxView({ side, alt, plates, card, papers, large = false, children }: Props) {
  const { canvas, words, plate, rest } = useDoor(card?.tone);
  const photo = PHOTOS[side];
  const open = card !== undefined;
  const { closed, open: opened } = stills(side, large, card?.tone ?? rest ?? "red");
  const size = { width: photo.width, height: photo.height, alt: "", loading: large ? "lazy" : "eager" } as const;

  return (
    <div className={`view ${side}`}>
      <div className="picture" role="img" aria-label={alt} style={{ aspectRatio: `${photo.width} / ${photo.height}` }}>
        <img src={closed} {...size} className={rest ? "off" : undefined} />
        {opened && <img src={opened} {...size} className={rest ? undefined : "off"} />}
        {side === "you" && (
          <canvas
            ref={canvas}
            width={DOOR.width}
            height={DOOR.height}
            style={{
              left: `${(DOOR.x / SPLIT) * 100}%`,
              top: `${(DOOR.y / photo.height) * 100}%`,
              width: `${(DOOR.width / SPLIT) * 100}%`,
            }}
          />
        )}
        <svg viewBox={`0 0 ${photo.width} ${photo.height}`} aria-hidden="true">
          {BUYERS.map((buyer, index) => {
            const lines = plates[index] ?? [];
            return (
              // Door B carries its plate away with it, so the words go when it opens.
              <g key={buyer} ref={index === YOURS ? plate : undefined} className={open && index === YOURS ? "plate gone" : "plate"} transform={photo.plates[index]}>
                <text x="6" y="29.5" className="letter">
                  {buyer}
                </text>
                {lines.map((line, row) => (
                  <text key={row} x="33" y={lines.length > 1 ? 17.5 + row * 16 : 26.5} className="engraved">
                    {line}
                  </text>
                ))}
              </g>
            );
          })}
          {BUYERS.map((buyer, index) => (
            <g key={buyer}>
              <g transform={photo.slots[index]} clipPath="url(#above-slot)">
                <g className={`bid-paper bid-${index}`}>
                  <rect x="12" y="-46" width="80" height="38" fill="url(#paper)" />
                  {papers?.[index] && (
                    <>
                      <text x="52" y="-22" className="paper-amount">
                        {papers[index].amount}
                      </text>
                      <text x="52" y="-22" className="paper-code">
                        {papers[index].code}
                      </text>
                    </>
                  )}
                </g>
              </g>
              <circle className={`lamp lamp-${index}`} {...photo.lamps[index]} r="34" fill="url(#lamp)" />
            </g>
          ))}
          {side === "you" && (
            <g ref={words} className={`card ${card?.tone ?? "red"}`} transform={photo.card}>
              <text x="11" y="21" className="card-title">
                {card?.title}
              </text>
              <text x="10" y="56" className="card-amount">
                {card?.amount}
              </text>
              <text x="11" y="77" className="card-title">
                {card && "tUSD"}
              </text>
            </g>
          )}
        </svg>
      </div>
      {children}
    </div>
  );
}
