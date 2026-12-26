import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { DOOR, PHOTOS, SPLIT, type Side } from "../lib/photo";
import { DOOR_FRAMES, PICTURES, type Tone } from "../lib/pictures";
import { prefersStill } from "../lib/motion";
import { BUYERS, YOURS } from "../lib/sale";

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
  /** Text laid over the photo, above and below the cabinet. */
  children: ReactNode;
}

/** Plays the rendered door frames whenever the door has to open or close. */
function useDoor(tone: Tone | undefined) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const words = useRef<SVGGElement>(null);
  const plate = useRef<SVGGElement>(null);
  const door = useRef({ at: tone ? 1 : 0 });
  const shown = useRef<Tone>(tone ?? "red");
  const frames = useRef<Record<Tone, HTMLImageElement[]>>({ red: [], white: [] });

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
        if (frame) pen.drawImage(frame, 0, 0, pen.canvas.width, pen.canvas.height);
        gsap.set(words.current, { opacity: gsap.utils.clamp(0, 1, (at - 0.8) * 5) });
      };
      draw();
      gsap.set(plate.current, { opacity: 0 });
      gsap.set(canvas.current, { autoAlpha: 1 });
      gsap.to(door.current, { at: goal, duration: tone ? 1 : 0.6, ease: tone ? "power2.inOut" : "power2.in", onUpdate: draw, onComplete: settle, overwrite: true });
    },
    { dependencies: [tone] },
  );
  return { canvas, words, plate };
}

/** One of the two steel cabinets, with everything that changes drawn onto its photo. */
export function BoxView({ side, alt, plates, card, children }: Props) {
  const { canvas, words, plate } = useDoor(card?.tone);
  const photo = PHOTOS[side];
  const open = card !== undefined;
  const picture = side === "chain" ? PICTURES.chain : card ? PICTURES[card.tone] : PICTURES.closed;

  return (
    <div className={`view ${side}`}>
      <div className="picture" role="img" aria-label={alt} style={{ aspectRatio: `${photo.width} / ${photo.height}` }}>
        <img src={picture} alt="" width={photo.width} height={photo.height} fetchPriority="high" />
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
                <rect className={`bid-paper bid-${index}`} x="12" y="-46" width="80" height="38" fill="url(#paper)" />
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
