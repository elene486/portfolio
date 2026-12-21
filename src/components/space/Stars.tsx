"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { stars as config } from "@/config/journey";
import { seededRandom } from "@/lib/random";
import type { Flight } from "./CameraRig";
import { FIELD_LENGTH, FIELD_START, moveStar } from "./starField";
import { WarpLines } from "./WarpLines";

// Runs once per star: where is it on screen, and how big?
const vertexShader = /* glsl */ `
  attribute float aSize;
  attribute float aSeed;
  uniform float uTime, uScale, uPixelRatio, uAspect, uCalm, uFadeStart, uFadeEnd, uTravel, uDim;
  uniform vec3 uPointer; // x, y, and how strongly the mouse pulls
  varying vec3 vColor;
  varying float vAlpha;
  ${moveStar}

  void main() {
    vec4 view = modelViewMatrix * vec4(moveStar(position, uTravel), 1.0);
    float dist = max(-view.z, 0.001);
    gl_Position = projectionMatrix * view;

    // Stars near the mouse drift aside and brighten a little.
    vec2 away = (gl_Position.xy / gl_Position.w - uPointer.xy) * vec2(uAspect, 1.0);
    float nearMouse = exp(-dot(away, away) * 12.0) * uPointer.z;
    vec2 push = normalize(away + 0.0001) / vec2(uAspect, 1.0);
    gl_Position.xy += push * nearMouse * 0.045 * gl_Position.w;

    // Closer stars are bigger. Very small ones get dimmer instead of
    // shrinking below a pixel, which would make them flicker.
    float size = aSize * uScale / dist;
    float smallest = 2.2 * uPixelRatio;
    gl_PointSize = clamp(size, smallest, 34.0 * uPixelRatio);

    float twinkle = 0.82 + 0.18 * sin(uTime * (0.5 + aSeed * 1.5) + aSeed * 40.0);
    float calm = uCalm * 1.12 - 0.06;
    vAlpha = min(1.0, size / smallest)
      * twinkle
      * (1.0 - uDim)
      * (1.0 + nearMouse * 0.7)
      * smoothstep(calm - 0.06, calm + 0.06, aSeed) // hide some stars in calm areas
      * smoothstep(1.5, 8.0, dist)                  // fade out before hitting the camera
      * (1.0 - smoothstep(uFadeStart, uFadeEnd, dist));
    vColor = color;
  }
`;

// Runs once per pixel of each star: a bright core with a soft glow around it.
const fragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float glow = pow(max(0.0, 1.0 - d), 2.6) * 0.45;
    float core = smoothstep(0.34, 0.04, d);
    float alpha = min(1.0, core + glow) * vAlpha;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(vColor, alpha);
    #include <colorspace_fragment>
  }
`;

type Place = (random: () => number) => { position: [number, number, number]; size: number };

function makeStars(count: number, seed: number, place: Place) {
  const random = seededRandom(seed);
  const palette = config.colors.map((c) => new THREE.Color(c));
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const seeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const { position, size } = place(random);
    positions.set(position, i * 3);
    palette[Math.floor(random() * palette.length)].toArray(colors, i * 3);
    sizes[i] = size;
    seeds[i] = random();
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
  return geometry;
}

/** Stars around the flight path. These rush past as you scroll. */
const besideThePath: Place = (random) => {
  const angle = random() * Math.PI * 2;
  // Start at 9 so no star sits right in the camera's way.
  const distance = 9 + Math.sqrt(random()) * 75;
  return {
    position: [Math.cos(angle) * distance, Math.sin(angle) * distance * 0.75, FIELD_START - random() * FIELD_LENGTH],
    size: 0.12 + random() ** 5 * 1.1,
  };
};

/** Stars so far away that they never get closer, like the real night sky. */
const farAway: Place = (random) => {
  const direction = new THREE.Vector3(random() * 2 - 1, random() * 2 - 1, -random() * 1.2).normalize();
  const [x, y, z] = direction.multiplyScalar(300);
  return { position: [x, y, z], size: 0.9 + random() ** 7 * 6 };
};

type Props = { flight: Flight; mouse: THREE.Vector3; phone: boolean; still: boolean };

export function Stars({ flight, mouse, phone, still }: Props) {
  const amount = phone ? config.phone : config.desktop;
  const backdrop = useRef<THREE.Points>(null);
  const gl = useThree((s) => s.gl);

  const [near, far] = useMemo(
    () => [makeStars(amount.near, 486, besideThePath), makeStars(amount.far, 2029, farAway)],
    [amount],
  );
  const [nearMaterial, farMaterial] = useMemo(() => {
    const make = (fadeStart: number, fadeEnd: number, start: number, length: number) =>
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: {
          uTime: { value: 0 },
          uScale: { value: 1 },
          uPixelRatio: { value: 1 },
          uAspect: { value: 1 },
          uCalm: { value: 0 },
          uFadeStart: { value: fadeStart },
          uFadeEnd: { value: fadeEnd },
          uPointer: { value: new THREE.Vector3() },
          uStart: { value: start },
          uLength: { value: length },
          uTravel: { value: 0 },
          uDim: { value: 0 },
        },
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
    // The far stars never travel, so their tunnel is simply big enough for all.
    return [make(90, 150, FIELD_START, FIELD_LENGTH), make(900, 1000, 1000, 2000)];
  }, []);

  // Free the graphics memory when the star field goes away.
  useEffect(() => () => [near, far].forEach((g) => g.dispose()), [near, far]);
  useEffect(() => () => [nearMaterial, farMaterial].forEach((m) => m.dispose()), [nearMaterial, farMaterial]);

  useFrame(({ camera, size, clock }, delta) => {
    const view = camera as THREE.PerspectiveCamera;
    const pixelRatio = gl.getPixelRatio();
    const scale = (size.height * pixelRatio) / (2 * Math.tan(THREE.MathUtils.degToRad(view.fov / 2)));
    for (const { uniforms: u } of [nearMaterial, farMaterial]) {
      u.uTime.value = still ? 0 : clock.elapsedTime;
      u.uScale.value = scale;
      u.uPixelRatio.value = pixelRatio;
      u.uAspect.value = size.width / size.height;
      u.uCalm.value = flight.calm;
      u.uPointer.value.lerp(mouse, 1 - Math.exp(-6 * Math.min(delta, 0.1)));
    }
    // In a warp, near stars turn into lines and far ones step back.
    nearMaterial.uniforms.uTravel.value = flight.travel;
    nearMaterial.uniforms.uDim.value = flight.stretch;
    farMaterial.uniforms.uDim.value = flight.stretch * 0.6;
    backdrop.current?.position.copy(camera.position);
  });

  return (
    <>
      <points geometry={near} material={nearMaterial} frustumCulled={false} />
      {!still && <WarpLines stars={near} flight={flight} />}
      <points ref={backdrop} geometry={far} material={farMaterial} frustumCulled={false} />
    </>
  );
}
