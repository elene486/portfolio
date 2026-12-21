"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { SUN } from "./light";
import type { PlanetBodyProps } from "./Planet";
import { project } from "./project";
import { Surface } from "./Surface";
import { useShaderMaterial } from "./useShaderMaterial";

/** The job sites, as [degrees east, degrees north], in the order they are visited. */
const SITES = [
  [-50, 34],
  [-12, 58],
  [36, 46],
  [58, 8],
  [22, 14],
  [30, -22],
  [-14, -14],
  [-46, -4],
].map(([east, north]) => {
  const [e, n] = [east, north].map(THREE.MathUtils.degToRad);
  return new THREE.Vector3(Math.cos(n) * Math.sin(e), Math.sin(n), Math.cos(n) * Math.cos(e));
});
const COUNT = SITES.length;
/** Where each satellite starts its round. */
const STARTS = [0, 2.6, 5.4];
const HEIGHT = 1.36; // how high they fly, in planet radii
const FLY = 0.68; // the part of each leg spent flying. The rest is spent at the site.

const { smoothstep } = THREE.MathUtils;

/** ServiceLog: satellites that travel between glowing job sites. */
export function SatellitePlanet(props: PlanetBodyProps) {
  const { uniforms } = props;
  const group = useRef<THREE.Group>(null);
  const satellites = useRef<THREE.InstancedMesh>(null);
  const beams = useRef<THREE.InstancedMesh>(null);

  const extra = useMemo(
    () => ({
      uSites: { value: SITES },
      // The flat plane each route lies in. It makes "how close is the line?" cheap.
      uRoutes: { value: SITES.map((s, i) => s.clone().cross(SITES[(i + 1) % COUNT]).normalize()) },
      uPings: { value: SITES.map(() => 0) },
      uSway: { value: 0 },
    }),
    [],
  );
  const round = useRef(0);
  const tools = useMemo(
    () => ({
      matrix: new THREE.Matrix4(), up: new THREE.Vector3(), ahead: new THREE.Vector3(), side: new THREE.Vector3(),
      place: new THREE.Vector3(), size: new THREE.Vector3(),
    }),
    [],
  );

  useFrame((_, delta) => {
    if (uniforms.uAlpha.value === 0 || !group.current || !satellites.current || !beams.current) return;
    const step = Math.min(delta, 0.1);
    round.current += step * (0.24 + uniforms.uHover.value * 0.3);
    // The planet rocks slowly, so the sites never turn away for long.
    const sway = Math.sin(uniforms.uTime.value * 0.16) * 0.3;
    extra.uSway.value = sway;
    group.current.rotation.y = -sway;

    const { matrix, up, ahead, side, place, size } = tools;
    extra.uPings.value.fill(0);
    STARTS.forEach((start, i) => {
      const at = (start + round.current) % COUNT;
      const from = Math.floor(at);
      const to = (from + 1) % COUNT;
      const leg = at - from;
      const flown = smoothstep(leg, 0, FLY);
      const route = extra.uRoutes.value[from];

      // Turn from one site to the next around the middle of the planet.
      up.copy(SITES[from]).applyAxisAngle(route, SITES[from].angleTo(SITES[to]) * flown);
      ahead.crossVectors(route, up);
      side.crossVectors(up, ahead);
      const lift = HEIGHT + Math.sin(flown * Math.PI) * 0.08 + (1 - uniforms.uArrive.value) * 0.5;
      place.copy(up).multiplyScalar(lift);
      size.setScalar(0.92 * uniforms.uArrive.value + 0.08);
      matrix.makeBasis(side, up, ahead).setPosition(place).scale(size);
      satellites.current!.setMatrixAt(i, matrix);

      // At a site: shine a light down and send out a ring.
      const visit = Math.max(0, (leg - FLY) / (1 - FLY));
      const shine = Math.sin(visit * Math.PI);
      if (visit > 0) extra.uPings.value[to] = visit;
      size.set(shine, lift - 1.03, shine);
      matrix.makeBasis(side, up, ahead).setPosition(place.copy(up).multiplyScalar((lift + 0.97) / 2)).scale(size);
      beams.current!.setMatrixAt(i, matrix);
    });
    satellites.current.instanceMatrix.needsUpdate = beams.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <Surface {...props} shader={ground} extra={extra} />
      <group ref={group}>
        <SatelliteShapes {...props} mesh={satellites} />
        <Beams {...props} mesh={beams} />
      </group>
    </>
  );
}

/* ------------------------------------------------------------- surface */

const ground = /* glsl */ `
  uniform vec3 uSites[${COUNT}];
  uniform vec3 uRoutes[${COUNT}];
  uniform float uPings[${COUNT}];
  uniform float uSway;

  void main() {
    vec3 p = normalize(vPoint);
    vec3 q = spin(p, uSway);

    // Land and sea, with a lighter line along the coast.
    // Fewer layers of noise add up to less, so level it out. Phones then get
    // the same land as desktops.
    float shape = fbm(q * 2.1 + 11.0) * 0.96875 / (1.0 - pow(0.5, float(OCTAVES)));
    float land = smoothstep(0.49, 0.525, shape);
    float coast = smoothstep(0.035, 0.0, abs(shape - 0.5));
    float detail = fbm(q * 8.0);
    vec3 sea = mix(uDark, uBase, 0.45 + detail * 0.35);
    vec3 color = mix(sea, mix(uBase, uLight, 0.35 + detail * 0.5), land);
    color += uLight * coast * 0.12;
    float clouds = smoothstep(0.52, 0.78, fbm(spin(q, uTime * 0.02) * vec3(2.0, 4.5, 2.0) + 3.0));
    color = mix(color, uLight * 1.1, clouds * 0.3);

    float day = smoothstep(-0.3, 0.9, dot(p, uSun));
    vec3 lit = mix(uDark * 0.3, color * 1.12, day);

    // Sites and the routes between them.
    float line = 0.0, dot_ = 0.0, halo = 0.0, ring = 0.0;
    for (int i = 0; i < ${COUNT}; i++) {
      vec3 a = uSites[i];
      vec3 b = i == ${COUNT - 1} ? uSites[0] : uSites[i + 1];
      vec3 n = uRoutes[i];
      float near = abs(dot(q, n));
      if (near < 0.012 && dot(cross(n, a), q) > 0.0 && dot(cross(b, n), q) > 0.0) {
        float along = acos(clamp(dot(a, normalize(q - n * dot(q, n))), -1.0, 1.0));
        float dash = smoothstep(0.35, 0.5, abs(fract(along * 13.0 - uTime * 0.35) - 0.5) * 2.0);
        line = max(line, smoothstep(0.011, 0.005, near) * dash);
      }
      float d = length(q - a);
      dot_ = max(dot_, smoothstep(0.05, 0.036, d));
      halo += exp(-d * d * 90.0);
      float ping = uPings[i];
      float size = 0.05 + ping * 0.24;
      ring = max(ring, smoothstep(0.022, 0.0, abs(d - size)) * (1.0 - ping) * step(0.001, ping));
    }
    vec3 gold = uAccent;
    lit = mix(lit, gold, line * 0.75 * mix(0.3, 1.0, uArrive));
    lit += gold * (halo * 0.5 + ring * 0.9) * mix(0.3, 1.0, uArrive);
    lit = mix(lit, mix(gold, vec3(1.0), 0.45), dot_);

    float edge = edgeOf(p);
    lit += mix(uGlowColor, uLight, 0.5) * pow(edge, 3.0) * (0.12 + day * 0.7);
    lit *= 1.0 + uHover * 0.08;
    gl_FragColor = vec4(lit, uAlpha);
    #include <colorspace_fragment>
  }
`;

/* ---------------------------------------------------------- satellites */

const satelliteVertex = /* glsl */ `
  attribute vec3 aColor;
  varying vec3 vColor, vOut;
  ${project}
  void main() {
    vColor = aColor;
    vOut = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * normal);
    gl_Position = project(modelViewMatrix * instanceMatrix * vec4(position, 1.0));
  }
`;
const satelliteFragment = /* glsl */ `
  uniform vec3 uSunView;
  uniform float uAlpha;
  varying vec3 vColor, vOut;
  void main() {
    float light = max(dot(normalize(vOut), uSunView), 0.0);
    gl_FragColor = vec4(vColor * (0.38 + 0.8 * light), uAlpha);
    #include <colorspace_fragment>
  }
`;

type Shapes = PlanetBodyProps & { mesh: React.RefObject<THREE.InstancedMesh | null> };

/** Built from boxes: a body, two solar panels, and a dish that looks down. */
function SatelliteShapes({ planet, uniforms, mesh }: Shapes) {
  const { light, accent } = planet.colors;
  const geometry = useMemo(() => {
    const paint = (shape: THREE.BufferGeometry, color: string) => {
      const c = new THREE.Color(color);
      const n = shape.getAttribute("position").count;
      shape.setAttribute("aColor", new THREE.Float32BufferAttribute(Array.from({ length: n }, () => c.toArray()).flat(), 3));
      return shape.index ? shape.toNonIndexed() : shape;
    };
    const box = (w: number, h: number, d: number, x: number, color: string) =>
      paint(new THREE.BoxGeometry(w, h, d).translate(x, 0, 0), color);
    const parts = [
      box(0.1, 0.13, 0.1, 0, "#f6f1e4"),
      box(0.42, 0.014, 0.014, 0, "#f6f1e4"),
      ...[-1, 1].flatMap((s) => [box(0.066, 0.012, 0.12, s * 0.115, light), box(0.066, 0.012, 0.12, s * 0.19, light)]),
      paint(new THREE.CylinderGeometry(0.016, 0.052, 0.036, 16).translate(0, -0.083, 0), accent),
    ];
    const whole = mergeGeometries(parts)!;
    parts.forEach((p) => p.dispose());
    return whole;
  }, [light, accent]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const material = useShaderMaterial(
    () => ({
      vertexShader: satelliteVertex,
      fragmentShader: satelliteFragment,
      uniforms: { ...uniforms, uSunView: { value: SUN } },
      transparent: true,
    }),
    [uniforms],
  );
  return <instancedMesh ref={mesh} args={[geometry, material, STARTS.length]} renderOrder={3} frustumCulled={false} />;
}

const beamVertex = /* glsl */ `
  varying float vHigh;
  ${project}
  void main() {
    vHigh = position.y + 0.5;
    gl_Position = project(modelViewMatrix * instanceMatrix * vec4(position, 1.0));
  }
`;
const beamFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uAlpha;
  varying float vHigh;
  void main() {
    gl_FragColor = vec4(uColor, (0.12 + vHigh * 0.3) * uAlpha);
    #include <colorspace_fragment>
  }
`;

/** The light a satellite shines on the site below it. */
function Beams({ planet, uniforms, mesh }: Shapes) {
  const { accent } = planet.colors;
  const cone = useMemo(() => new THREE.CylinderGeometry(0.02, 0.085, 1, 20, 1, true), []);
  useEffect(() => () => cone.dispose(), [cone]);
  const material = useShaderMaterial(
    () => ({
      vertexShader: beamVertex,
      fragmentShader: beamFragment,
      uniforms: { ...uniforms, uColor: { value: new THREE.Color(accent) } },
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
    [uniforms, accent],
  );
  return <instancedMesh ref={mesh} args={[cone, material, STARTS.length]} renderOrder={2} frustumCulled={false} />;
}
