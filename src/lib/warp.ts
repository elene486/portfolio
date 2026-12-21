import { warp as config } from "@/config/journey";
import type { PlanetId } from "@/config/planets";

/** A planet's place on screen. Any unit works, as long as it is measured from the same center. */
export type Pose = { x: number; y: number; size: number };

/** The warp that is playing now, or the last one. The page starts it, and the 3D scene follows. */
export const warp = {
  startedAt: -Infinity,
  /** 1 dives forward, -1 pulls back. */
  direction: 1 as 1 | -1,
  /** The planet that is on both pages, if there is one. */
  planet: null as PlanetId | null,
};

export function startWarp(direction: 1 | -1, planet: PlanetId | null) {
  Object.assign(warp, { startedAt: performance.now(), direction, planet });
}

/** 0 when a warp starts, 1 when it is over. */
export function warpProgress() {
  return Math.min(1, (performance.now() - warp.startedAt) / (config.seconds * 1000));
}

/** Speed over time: starts still, fastest in the middle, ends still. */
export const surge = (t: number) => Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ** 2;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Where the planet is during the warp. It glides from its old place to its new
 * one, and on the way it swings to the middle of the screen and comes close.
 * Pulling back does the opposite: it shrinks into the distance first.
 */
export function poseDuringWarp(from: Pose, to: Pose, t: number, direction: 1 | -1): Pose {
  const glide = t * t * (3 - 2 * t);
  const rush = surge(t);
  return {
    x: mix(from.x, to.x, glide) * (1 - 0.75 * rush),
    y: mix(from.y, to.y, glide) * (1 - 0.75 * rush),
    size: mix(from.size, to.size, glide) * config.closeUp ** (rush * direction),
  };
}
