"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { MathUtils, type Vector3 } from "three";
import { stops } from "@/config/journey";
import { LAST_STOP, placeOnPath } from "@/lib/flightPath";
import { journey } from "@/lib/journey";

const { lerp, damp, clamp } = MathUtils;

/** What the camera shares with the rest of the scene. */
export type Flight = { at: number | null; calm: number };

type Props = { flight: Flight; mouse: Vector3; still: boolean };

/**
 * Moves the camera along one smooth curve through every stop. Scrolling sets
 * journey.target, and the camera eases toward it, so it never jumps.
 */
export function CameraRig({ flight, mouse, still }: Props) {
  const sway = useRef({ x: 0, y: 0 });

  useFrame(({ camera }, delta) => {
    const step = Math.min(delta, 0.1);
    const target = clamp(journey.target, 0, LAST_STOP);
    // Start in the right place, then glide. With reduced motion, never glide.
    flight.at = still || flight.at === null ? target : damp(flight.at, target, 5, step);
    placeOnPath(camera, flight.at);

    // Lean a little toward the mouse.
    const s = sway.current;
    s.x = still ? 0 : damp(s.x, mouse.x, 2.5, step);
    s.y = still ? 0 : damp(s.y, mouse.y, 2.5, step);
    camera.rotation.x += s.y * 0.025;
    camera.rotation.y -= s.x * 0.035;

    const from = Math.floor(flight.at);
    const to = Math.min(from + 1, LAST_STOP);
    flight.calm = lerp(stops[from].calm, stops[to].calm, flight.at - from);
  });

  return null;
}
