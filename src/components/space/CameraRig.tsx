"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { stops } from "@/config/journey";
import { journey } from "@/lib/journey";

/** What the camera shares with the rest of the scene. */
export type Flight = { at: number | null; calm: number };

const LAST = stops.length - 1;
const { lerp, damp, clamp } = THREE.MathUtils;

type Props = { flight: Flight; mouse: THREE.Vector3; still: boolean };

/**
 * Moves the camera along one smooth curve through every stop. Scrolling sets
 * journey.target, and the camera eases toward it, so it never jumps.
 */
export function CameraRig({ flight, mouse, still }: Props) {
  const path = useMemo(
    () => new THREE.CatmullRomCurve3(stops.map((s) => new THREE.Vector3(...s.position)), false, "centripetal"),
    [],
  );
  const sway = useRef({ x: 0, y: 0 });
  const tangent = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ camera }, delta) => {
    const step = Math.min(delta, 0.1);
    const target = clamp(journey.target, 0, LAST);
    // Start in the right place, then glide. With reduced motion, never glide.
    flight.at = still || flight.at === null ? target : damp(flight.at, target, 5, step);

    path.getPoint(flight.at / LAST, camera.position);
    path.getTangent(flight.at / LAST, tangent);

    // Turn halfway into the curve, like a passenger looking out of the front.
    const s = sway.current;
    s.x = still ? 0 : damp(s.x, mouse.x, 2.5, step);
    s.y = still ? 0 : damp(s.y, mouse.y, 2.5, step);
    const turn = Math.atan2(-tangent.x, -tangent.z);
    camera.rotation.set(tangent.y * 0.4 + s.y * 0.025, turn * 0.5 - s.x * 0.035, turn * 0.15, "YXZ");

    const from = Math.floor(flight.at);
    const to = Math.min(from + 1, LAST);
    flight.calm = lerp(stops[from].calm, stops[to].calm, flight.at - from);
  });

  return null;
}
