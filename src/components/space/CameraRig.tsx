"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { MathUtils, type Vector3 } from "three";
import { stops, warp as config } from "@/config/journey";
import { LAST_STOP, placeOnPath } from "@/lib/flightPath";
import { journey } from "@/lib/journey";
import { surge, warp, warpProgress } from "@/lib/warp";
import { FIELD_LENGTH } from "./starField";

const { lerp, damp, clamp, smoothstep, euclideanModulo } = MathUtils;

/** What the camera shares with the rest of the scene. */
export type Flight = {
  /** The position on the flight path. */
  at: number | null;
  /** How many stars to hide, from 0 to 1. */
  calm: number;
  /** The warp speed, from -1 (backward) to 1 (forward). */
  speed: number;
  /** How far the warp has moved the stars. */
  travel: number;
  /** 0 shows stars as dots, 1 as lines. */
  stretch: number;
};

type Props = { flight: Flight; mouse: Vector3; still: boolean };

/**
 * Moves the camera along one smooth curve through every stop. Scrolling sets
 * journey.target, and the camera eases toward it, so it never jumps.
 */
export function CameraRig({ flight, mouse, still }: Props) {
  const sway = useRef({ x: 0, y: 0 });
  const dive = useRef({ startedAt: warp.startedAt, from: 0 });

  useFrame(({ camera }, delta) => {
    const step = Math.min(delta, 0.1);
    const target = clamp(journey.target, 0, LAST_STOP);
    // Start in the right place, then glide. With reduced motion, never glide.
    if (still || flight.at === null) flight.at = target;
    const d = dive.current;
    if (d.startedAt !== warp.startedAt) Object.assign(d, { startedAt: warp.startedAt, from: flight.at });
    const progress = still ? 1 : warpProgress();
    // In a warp, take the whole warp to get there. Otherwise follow the scroll.
    flight.at =
      progress < 1 ? lerp(d.from, target, smoothstep(progress, 0, 1)) : damp(flight.at, target, 5, step);
    placeOnPath(camera, flight.at);

    // Lean a little toward the mouse.
    const s = sway.current;
    s.x = still ? 0 : damp(s.x, mouse.x, 2.5, step);
    s.y = still ? 0 : damp(s.y, mouse.y, 2.5, step);
    camera.rotation.x += s.y * 0.025;
    camera.rotation.y -= s.x * 0.035;

    // Ease toward the warp speed, so a second click halfway through is smooth too.
    const speed = still ? 0 : surge(progress) * warp.direction;
    flight.speed = damp(flight.speed, speed, 18, step);
    flight.travel = euclideanModulo(flight.travel + flight.speed * config.starSpeed * step, FIELD_LENGTH);
    flight.stretch = smoothstep(Math.abs(flight.speed), 0.01, 0.3);

    const from = Math.floor(flight.at);
    const to = Math.min(from + 1, LAST_STOP);
    flight.calm = lerp(stops[from].calm, stops[to].calm, flight.at - from);
  });

  return null;
}
