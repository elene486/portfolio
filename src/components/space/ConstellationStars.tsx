"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { lines, stars } from "@/config/constellation";
import { stops, VIEWING_DISTANCE } from "@/config/journey";
import { VIEW_HEIGHT, viewpointAt } from "@/lib/flightPath";
import { journey } from "@/lib/journey";
import { seededRandom } from "@/lib/random";
import type { Flight } from "./CameraRig";
import { LIGHT_AND_COVER } from "./planets/Surface";
import { useShaderMaterial } from "./planets/useShaderMaterial";

const STOP = stops.findIndex((s) => s.id === "contact");
const SECONDS = 2.4; // how long it takes to gather and connect
const LINES_START = 0.42; // when the first line starts, from 0 to 1
const { clamp, smoothstep } = THREE.MathUtils;

/** The same box as the drawn version, so both line up exactly. */
const place = ([x, y]: [number, number]) => [(x * 520 + 20) / 560 - 0.5, (0.5 - (y * 240 + 20) / 280) / 2] as const;

const starVertex = /* glsl */ `
  attribute vec3 aFrom, aTo;
  attribute vec3 aLook; // size, delay, random number
  uniform float uProgress, uTime, uPixel;
  varying vec2 vAt;
  varying float vLight;
  void main() {
    // Each star leaves a moment after the one before it.
    float t = smoothstep(0.0, 1.0, clamp((uProgress - aLook.y * 0.2) / 0.36, 0.0, 1.0));
    vec3 at = mix(aFrom, aTo, t);
    // Swing in on a curve, not a straight line.
    at.xy += vec2(aTo.y - aFrom.y, aFrom.x - aTo.x) * sin(t * 3.14159) * 0.18;
    vAt = position.xy;
    vLight = (0.45 + t * 0.55) * (0.88 + 0.12 * sin(uTime * (1.1 + aLook.z) + aLook.z * 30.0));
    vec4 view = modelViewMatrix * vec4(at, 1.0);
    float scale = length(modelViewMatrix[0].xyz);
    view.xy += position.xy * aLook.x * uPixel * scale;
    gl_Position = projectionMatrix * view;
  }
`;
const starFragment = /* glsl */ `
  uniform vec3 uGold;
  uniform float uAlpha;
  varying vec2 vAt;
  varying float vLight;
  void main() {
    float d = length(vAt);
    float core = smoothstep(0.17, 0.1, d);
    float halo = pow(max(0.0, 1.0 - d), 5.0) * 0.42;
    vec3 color = mix(uGold, vec3(1.0, 0.95, 0.83), core);
    // The core covers the ends of the lines. The halo only adds light.
    gl_FragColor = vec4(color * max(core, halo * vLight), core) * uAlpha * mix(1.0, vLight, 0.4);
    if (gl_FragColor.r < 0.0003) discard;
    #include <colorspace_fragment>
  }
`;

const lineVertex = /* glsl */ `
  attribute vec4 aEnds; // from x, y and to x, y
  attribute float aOrder;
  uniform float uPixel;
  varying vec2 vAt;
  varying float vOrder;
  void main() {
    vAt = position.xy;
    vOrder = aOrder;
    vec2 way = aEnds.zw - aEnds.xy;
    vec2 across = normalize(vec2(-way.y, way.x));
    vec2 at = aEnds.xy + way * position.y + across * position.x * 2.2 * uPixel;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 0.0, 1.0);
  }
`;
const lineFragment = /* glsl */ `
  uniform vec3 uGold;
  uniform float uAlpha, uProgress, uTime;
  varying vec2 vAt;
  varying float vOrder;
  void main() {
    // Lines are drawn one after another, each from its first star to its second.
    float count = ${lines.length.toFixed(1)};
    float drawn = (uProgress - ${LINES_START}) / ${(1 - LINES_START).toFixed(2)} * count - vOrder;
    float shown = smoothstep(0.0, 0.03, drawn - vAt.y);
    float tip = exp(-abs(drawn - vAt.y) * 9.0) * step(uProgress, 0.999);
    // Once it is finished, a soft light keeps running along the letters.
    float run = mod(uTime * 1.5, count + 5.0) - (vOrder + vAt.y);
    float light = exp(-run * run * 5.0) * step(0.999, uProgress);
    float side = smoothstep(1.0, 0.25, abs(vAt.x));
    float alpha = side * shown * (0.5 + (tip + light) * 0.5) * uAlpha;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(mix(uGold, vec3(1.0, 0.95, 0.83), (tip + light) * 0.6), alpha);
    #include <colorspace_fragment>
  }
`;

/** Loose stars that gather at the end of the journey and connect into EM. */
export function ConstellationStars({ flight }: { flight: Flight }) {
  const group = useRef<THREE.Group>(null);
  const progress = useRef(0);
  const frame = useRef(0);
  const viewpoint = useMemo(() => viewpointAt(STOP), []);

  const [starShape, lineShape] = useMemo(() => {
    const random = seededRandom(33);
    const make = (corners: number[], attributes: Record<string, [values: number[], size: number]>) => {
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(corners, 3));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      for (const [name, [values, size]] of Object.entries(attributes)) {
        g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(values), size));
        g.instanceCount = values.length / size;
      }
      return g;
    };
    return [
      make([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], {
        aFrom: [stars.flatMap(() => [(random() - 0.5) * 2.6, (random() - 0.5) * 1.7, -0.2 - random() * 0.9]), 3],
        aTo: [stars.flatMap((s) => [...place(s), 0]), 3],
        aLook: [stars.flatMap((_, i) => [i % 3 === 0 ? 34 : 26, i / stars.length, random()]), 3],
      }),
      make([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], {
        aEnds: [lines.flatMap(([a, b]) => [...place(stars[a]), ...place(stars[b])]), 4],
        aOrder: [lines.map((_, i) => i), 1],
      }),
    ];
  }, []);
  useEffect(() => () => [starShape, lineShape].forEach((g) => g.dispose()), [starShape, lineShape]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uAlpha: { value: 0 },
      uProgress: { value: 0 },
      /** The size of one pixel, compared to the width of the whole drawing. */
      uPixel: { value: 0.002 },
      uGold: { value: new THREE.Color("#f6c667") },
    }),
    [],
  );
  const look = { uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending };
  const starMaterial = useShaderMaterial(() => ({ ...look, ...LIGHT_AND_COVER, vertexShader: starVertex, fragmentShader: starFragment }), [uniforms]);
  const lineMaterial = useShaderMaterial(() => ({ ...look, vertexShader: lineVertex, fragmentShader: lineFragment }), [uniforms]);

  useFrame(({ size }, delta) => {
    const me = group.current;
    const spot = journey.spots.constellation;
    const away = Math.abs((flight.at ?? 0) - STOP);
    if (!me) return;
    me.visible = Boolean(spot) && away < 0.9;
    if (!spot || !me.visible) {
      progress.current = 0;
      uniforms.uAlpha.value = 0;
      // Like the planets, draw it invisibly once so it is ready. Its turn comes last.
      me.visible = frame.current++ === STOP * 8;
      return;
    }
    const step = Math.min(delta, 0.1);
    // Scrolling decides how far it may get, and time decides how fast. A quick
    // jump from the menu still shows the whole thing being drawn.
    const goal = 1 - smoothstep(away, 0.08, 0.7);
    const most = step / SECONDS;
    progress.current += clamp(goal - progress.current, -most * 2, most);

    const unit = VIEW_HEIGHT / size.height;
    const x = (spot.x - size.width / 2) * unit;
    const y = (size.height / 2 - spot.y + window.scrollY - spot.restingScroll) * unit;
    me.position.set(x, y, -VIEWING_DISTANCE).applyMatrix4(viewpoint.matrixWorld);
    me.quaternion.copy(viewpoint.quaternion);
    me.scale.setScalar(spot.width * unit);

    uniforms.uTime.value += step;
    uniforms.uProgress.value = progress.current;
    uniforms.uAlpha.value = 1 - smoothstep(away, 0.5, 0.85);
    uniforms.uPixel.value = 1 / spot.width;
  });

  return (
    <group ref={group} visible={false}>
      <mesh geometry={lineShape} material={lineMaterial} renderOrder={1} frustumCulled={false} />
      <mesh geometry={starShape} material={starMaterial} renderOrder={2} frustumCulled={false} />
    </group>
  );
}
