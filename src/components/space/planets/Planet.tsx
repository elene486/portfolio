"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type ComponentType } from "react";
import * as THREE from "three";
import { FIELD_OF_VIEW, stops, VIEWING_DISTANCE } from "@/config/journey";
import { planets, type Planet as PlanetConfig, type PlanetId } from "@/config/planets";
import { placeOnPath } from "@/lib/flightPath";
import { journey } from "@/lib/journey";
import type { Flight } from "../CameraRig";
import { Glow } from "./Glow";

const { damp, smoothstep, clamp } = THREE.MathUtils;

/** Values every part of a planet reads in its shaders. */
export type PlanetUniforms = {
  uTime: { value: number };
  /** 0 hidden, 1 fully visible. */
  uAlpha: { value: number };
  /** 0 far away, 1 when the camera has arrived. */
  uArrive: { value: number };
  /** 0 to 1 while the mouse is on the planet. */
  uHover: { value: number };
  /** The direction to the sun, as seen from the planet. */
  uSun: { value: THREE.Vector3 };
  /** Where the camera is, as seen from the planet, in planet radii. */
  uEye: { value: THREE.Vector3 };
  /** The planet's radius in the 3D world. */
  uRadius: { value: number };
};

export type PlanetBodyProps = { planet: PlanetConfig; uniforms: PlanetUniforms; phone: boolean };

type Props = {
  id: PlanetId;
  flight: Flight;
  mouse: THREE.Vector3;
  phone: boolean;
  Body: ComponentType<PlanetBodyProps>;
};

/** The same light for every planet: from the upper left, a bit toward us. */
const SUN = new THREE.Vector3(-0.66, 0.52, 0.5).normalize();
const TILT = new THREE.Quaternion();
const LEAN = new THREE.Euler();
/** The planet's radius compared to the width of the space left for it. */
const RADIUS = 0.28;
/** The height of the view, in world units, at the planet's distance. */
const VIEW_HEIGHT = 2 * VIEWING_DISTANCE * Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2));

/**
 * Puts a planet in space so that, when the camera arrives, it sits exactly in
 * the gap the page layout leaves for it. That works on any screen size.
 */
export function Planet({ id, flight, mouse, phone, Body }: Props) {
  const planet: PlanetConfig = planets[id];
  const stop = stops.findIndex((s) => s.id === id);
  const group = useRef<THREE.Group>(null);
  const shown = useRef<{ x: number; y: number; radius: number } | null>(null);
  const lean = useRef({ x: 0, y: 0 });
  const warmUp = useRef(3);

  // A stand-in for the camera, waiting at this planet's stop.
  const viewpoint = useMemo(() => {
    const object = new THREE.Object3D();
    placeOnPath(object, stop);
    object.updateMatrixWorld();
    return object;
  }, [stop]);

  const uniforms = useMemo<PlanetUniforms>(
    () => ({
      uTime: { value: 0 },
      uAlpha: { value: 0 },
      uArrive: { value: 0 },
      uHover: { value: 0 },
      uSun: { value: new THREE.Vector3() },
      uEye: { value: new THREE.Vector3() },
      uRadius: { value: 1 },
    }),
    [],
  );

  // After the camera has moved (that one runs first), place the planet.
  useFrame(({ camera, size }, delta) => {
    const me = group.current;
    const spot = journey.spots[id];
    const away = Math.abs((flight.at ?? 0) - stop);
    if (!me) return;

    // Draw it invisibly for the first few frames, while the page is still
    // fading in. The graphics card then has it ready, with no stutter later.
    if (warmUp.current > 0) {
      warmUp.current--;
      me.visible = true;
      me.position.set(0, 0, -VIEWING_DISTANCE).applyMatrix4(camera.matrixWorld);
      return;
    }

    me.visible = Boolean(spot) && away < 1;
    if (!spot || !me.visible) {
      shown.current = null;
      return;
    }

    const step = Math.min(delta, 0.1);
    const unit = VIEW_HEIGHT / size.height; // world units per pixel
    const radius = spot.width * RADIUS * planet.size * unit;
    const x = (spot.x - size.width / 2) * unit + planet.offset[0] * radius * 2;
    const y = (size.height / 2 - spot.y) * unit + planet.offset[1] * radius * 2;

    // Glide when the layout changes, for example when a project page opens.
    const s = (shown.current ??= { x, y, radius });
    s.x = damp(s.x, x, 5, step);
    s.y = damp(s.y, y, 5, step);
    s.radius = damp(s.radius, radius, 5, step);

    // Scrolling lifts the planet together with the text beside it.
    const scrolled = (window.scrollY - spot.restingScroll) * unit;
    me.position.set(s.x, s.y + scrolled, -VIEWING_DISTANCE).applyMatrix4(viewpoint.matrixWorld);
    me.scale.setScalar(s.radius);

    // Tilt with the mouse, like tilting the phone in the game.
    const l = lean.current;
    l.x = damp(l.x, mouse.x * mouse.z, 3, step);
    l.y = damp(l.y, mouse.y * mouse.z, 3, step);
    // Tip it toward us so the ring opens up, turned to match the camera.
    me.quaternion.copy(camera.quaternion).multiply(TILT.setFromEuler(LEAN.set(0.46 - l.y * 0.1, 0, 0.27 - l.x * 0.12, "ZXY")));
    me.updateMatrixWorld();

    const distance = -me.position.clone().applyMatrix4(camera.matrixWorldInverse).z;
    if (distance < 1.5) me.visible = false; // about to pass behind us
    uniforms.uTime.value += step;
    uniforms.uRadius.value = s.radius;
    uniforms.uArrive.value = 1 - smoothstep(away, 0.06, 0.7);
    uniforms.uAlpha.value =
      (1 - smoothstep(distance, VIEWING_DISTANCE * 2.4, VIEWING_DISTANCE * 3.4)) * smoothstep(distance, 2, 7);
    uniforms.uHover.value = clamp(damp(uniforms.uHover.value, journey.hovered === id ? 1 : 0, 5, step), 0, 1);

    const toLocal = me.quaternion.clone().invert();
    uniforms.uSun.value.copy(SUN).applyQuaternion(camera.quaternion).applyQuaternion(toLocal);
    // Straight in front, to match project() in the shaders.
    uniforms.uEye.value.set(0, 0, distance / s.radius).applyQuaternion(camera.quaternion).applyQuaternion(toLocal);
  });

  return (
    <group ref={group} visible={false}>
      <Glow color={planet.colors.glow} uniforms={uniforms} strength={phone ? 0.65 : 1} />
      <Body planet={planet} uniforms={uniforms} phone={phone} />
    </group>
  );
}
