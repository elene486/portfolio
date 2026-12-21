/**
 * Where we are in the flight. Scrolling writes to this and the 3D scene reads
 * it on every frame. It is a plain object and not React state, because it
 * changes up to 120 times a second and nothing needs to re-render.
 */
export const journey = {
  /** 0 is the first stop, 1 the second, and 1.5 is halfway between them. */
  target: 0,
};
