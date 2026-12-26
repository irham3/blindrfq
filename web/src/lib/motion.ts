export const MOTION_OK = "(prefers-reduced-motion: no-preference)";

/** Read when an effect or a click runs, never while rendering. */
export const prefersStill = () => !matchMedia(MOTION_OK).matches;
