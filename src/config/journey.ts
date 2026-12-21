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
const VIEWING_DISTANCE = 13;

const planetStops: Stop[] = projects.map(({ id }) => {
  const [x, y, z] = planets[id].position;
  // Swinging a little away from each planet turns the flight into a curve.
  return { id, position: [x * -0.35, y + 0.4, z + VIEWING_DISTANCE], calm: 0.15 };
});

export const stops: Stop[] = [
  { id: "top", position: [0, 0, 8], calm: 0 },
  ...planetStops,
  { id: "about", position: [2, 3, -196], calm: 0.88 },
  { id: "contact", position: [0, 0, -236], calm: 0.35 },
];

export const stars = {
  desktop: { near: 2600, far: 1300, maxPixelRatio: 2 },
  phone: { near: 1300, far: 750, maxPixelRatio: 1.5 },
  colors: ["#ffffff", "#ffffff", "#d6e2ff", "#ffe2a6", "#ffc9b0"],
};
