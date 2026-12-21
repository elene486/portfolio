/**
 * The flight: where the camera stops, and how many stars there are.
 * Planet stops are worked out from config/planets.ts, so moving a planet
 * moves its stop too.
 */
import { projects } from "./content";
import { planets } from "./planets";

export type Stop = {
  /** The id of the page section this stop belongs to. */
  id: string;
  position: [x: number, y: number, z: number];
  /** 0 shows every star, 1 hides them all. */
  calm: number;
};

/** How far in front of a planet the camera waits. */
export const VIEWING_DISTANCE = 13;

/** The camera's vertical field of view, in degrees. */
export const FIELD_OF_VIEW = 50;

const planetStops: Stop[] = projects.map(({ id }) => {
  const { side, z } = planets[id];
  // Swinging from side to side turns the flight into a curve. Each swing also
  // carries the camera away from the planet it is leaving.
  return { id, position: [side === "right" ? 2 : -2, 0.4, z + VIEWING_DISTANCE], calm: 0.15 };
});

export const stops: Stop[] = [
  { id: "top", position: [0, 0, 8], calm: 0 },
  ...planetStops,
  { id: "about", position: [2, 3, -196], calm: 0.88 },
  { id: "contact", position: [0, 0, -236], calm: 0.35 },
];

export const stars = {
  desktop: { near: 2600, far: 1300, maxPixelRatio: 2 },
  phone: { near: 1300, far: 750, maxPixelRatio: 2 },
  colors: ["#ffffff", "#ffffff", "#d6e2ff", "#ffe2a6", "#ffc9b0"],
};

/** The warp between a planet on the journey and its own page. */
export const warp = {
  /** How long the whole dive takes, in seconds. */
  seconds: 1.3,
  /** When the new page's text starts to fade in. */
  textAfter: 0.8,
  /** How much bigger the planet gets at the closest point. */
  closeUp: 1.8,
  /** How fast the stars rush past at full speed, in world units per second. */
  starSpeed: 380,
  /** How long the star lines get: how far a star moves in this many seconds. */
  trail: 0.11,
};
