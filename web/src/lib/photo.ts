/**
 * Where things sit in the photo of the two cabinets, in its own pixels.
 * Written by web/scripts/render/pack.py from the 3D scene, so words land exactly on the plates and the card.
 */
export type Side = "you" | "chain";

/** The photo is cut here into the left and the right cabinet. */
export const SPLIT = 940;
/** The part of the left picture that the door frames cover. */
export const DOOR = { x: 440, y: 230, width: 500, height: 330 };

export const PHOTOS = {
  you: {
    width: SPLIT,
    height: 960,
    plates: [
      "matrix(1.4009 -0.0500 0.0341 1.3902 200.1 403.5)",
      "matrix(1.3456 -0.0474 0.0171 1.3634 562.0 390.3)",
      "matrix(1.3904 -0.0658 0.0341 1.3707 205.1 611.5)",
      "matrix(1.3351 -0.0640 0.0146 1.3439 564.6 594.5)",
    ],
    slots: [
      "matrix(1.4000 -0.0442 0.0353 1.3882 235.6 321.7)",
      "matrix(1.3538 -0.0423 0.0235 1.3647 538.5 312.0)",
      "matrix(1.3885 -0.0606 0.0235 1.3765 240.4 530.4)",
      "matrix(1.3423 -0.0577 0.0235 1.3647 541.3 517.4)",
    ],
    lamps: [
      { cx: 410.2, cy: 384.3 },
      { cx: 512.2, cy: 380.5 },
      { cx: 413.6, cy: 590.1 },
      { cx: 515.2, cy: 585.4 },
    ],
    card: "matrix(1.3467 -0.0353 0.0326 1.3598 484.0 336.6)",
  },
  chain: {
    width: 860,
    height: 960,
    plates: [
      "matrix(1.3281 -0.0500 -0.0122 1.3902 202.0 403.5)",
      "matrix(1.2754 -0.0482 -0.0268 1.3610 545.0 390.4)",
      "matrix(1.3193 -0.0649 -0.0122 1.3707 200.3 611.5)",
      "matrix(1.2649 -0.0640 -0.0268 1.3439 541.3 594.5)",
    ],
    slots: [
      "matrix(1.3269 -0.0433 -0.0118 1.4000 238.1 321.6)",
      "matrix(1.2827 -0.0423 -0.0235 1.3765 525.1 312.0)",
      "matrix(1.3192 -0.0596 -0.0118 1.3765 236.1 530.4)",
      "matrix(1.2721 -0.0587 -0.0235 1.3529 521.6 517.5)",
    ],
    lamps: [
      { cx: 401.5, cy: 384.3 },
      { cx: 498.1, cy: 380.5 },
      { cx: 398.5, cy: 590.2 },
      { cx: 494.9, cy: 585.4 },
    ],
    card: undefined,
  },
};
