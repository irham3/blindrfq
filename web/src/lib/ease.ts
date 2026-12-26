export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const smooth = (t: number) => t * t * (3 - 2 * t);
/** How far `value` has come between two points, from 0 to 1. */
export const between = (value: number, from: number, to: number) => clamp((value - from) / (to - from));
