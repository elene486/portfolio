"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Balls, type Ball } from "./Balls";
import type { PlanetBodyProps } from "./Planet";
import { project } from "./project";
import { LIGHT_AND_COVER, Surface } from "./Surface";
import { useShaderMaterial } from "./useShaderMaterial";

/**
 * The 3D periodic table: a glass planet that is a carbon atom. Six protons and
 * six neutrons in the middle, and six electrons, two on each of three orbits.
 */
export function AtomPlanet(props: PlanetBodyProps) {
  // Add to the angle bit by bit, so speeding up on hover never makes it jump.
  const turn = useMemo(() => ({ value: 0 }), []);
  useFrame((_, delta) => {
    turn.value += Math.min(delta, 0.1) * (0.75 + props.uniforms.uHover.value * 1.6);
  });
  return (
    <>
      <Nucleus {...props} turn={turn} />
      <Surface {...props} shader={glass} glass />
      {ORBITS.map((orbit) => (
        <OrbitLine key={orbit.tilt} {...props} turn={turn} orbit={orbit} />
      ))}
      <Electrons {...props} turn={turn} />
    </>
  );
}

type Turn = { value: number };
type Orbit = { tilt: number; back: number; start: number; speed: number };

const DISTANCE = 1.52; // from the middle to an electron, in planet radii
/** How far each orbit is turned on the screen and leaned back, and where its electrons begin. */
const ORBITS: Orbit[] = [
  { tilt: 12, back: 0.82, start: 0.4, speed: 1 },
  { tilt: 72, back: 0.56, start: 2.3, speed: -0.86 },
  { tilt: 132, back: 0.07, start: 4.4, speed: 0.93 },
].map((o) => ({ ...o, tilt: THREE.MathUtils.degToRad(o.tilt) }));

const X = new THREE.Vector3(1, 0, 0);
const Z = new THREE.Vector3(0, 0, 1);
const lean = new THREE.Quaternion();
/** Turns a flat circle into a tilted orbit. The orbits fan out as we arrive. */
function orbitRotation(orbit: Orbit, arrive: number, out: THREE.Quaternion) {
  return out.setFromAxisAngle(Z, orbit.tilt * arrive).multiply(lean.setFromAxisAngle(X, -orbit.back));
}

/* -------------------------------------------------------------- glass */

const glass = /* glsl */ `
  void main() {
    vec3 p = normalize(vPoint);
    vec3 toEye = normalize(uEye - p);
    float edge = edgeOf(p);
    float light = dot(p, uSun);

    // Clear in the middle, denser toward the edge, like a real glass ball.
    vec3 color = uBase * (0.012 + pow(edge, 2.4) * 0.42);
    color += uLight * pow(edge, 5.0) * (0.3 + 0.7 * smoothstep(-0.6, 0.8, light));

    // Light goes in at the upper left and gathers on the far side.
    float gathered = pow(max(dot(p, normalize(toEye * 0.55 - uSun)), 0.0), 5.0);
    color += mix(uBase, uLight, 0.4) * gathered * 0.2;

    // Slow, faint streaks inside.
    float streaks = fbm(spin(p, uTime * 0.05) * vec3(1.6, 4.0, 1.6));
    color += uBase * smoothstep(0.45, 0.8, streaks) * 0.035;

    // The reflection of the light: a small spark and a curved streak.
    float shine = dot(p, normalize(uSun + toEye));
    color += vec3(pow(max(shine, 0.0), 700.0) * 0.8 + pow(max(shine, 0.0), 60.0) * 0.03);
    float arc = smoothstep(0.5, 0.56, edge) * smoothstep(0.68, 0.62, edge) * smoothstep(0.72, 0.86, light);
    color += vec3(arc * 0.45);

    color *= 1.0 + uHover * 0.15;
    float cover = 0.1 + pow(edge, 1.8) * 0.45;
    gl_FragColor = vec4(color + uDark * cover * 0.35, cover) * uAlpha;
    #include <colorspace_fragment>
  }
`;

/* ------------------------------------------------- protons and neutrons */

function Nucleus({ planet, uniforms, turn }: PlanetBodyProps & { turn: Turn }) {
  const { light } = planet.colors;
  const { balls, places } = useMemo(() => {
    const count = 12;
    // Spread the points evenly over a small ball, like seeds on a sunflower.
    const places = Array.from({ length: count }, (_, i) => {
      const y = 1 - (2 * (i + 0.5)) / count;
      const angle = i * Math.PI * (3 - Math.sqrt(5));
      const r = Math.sqrt(1 - y * y);
      return new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r).multiplyScalar(0.175);
    });
    const balls = places.map<Ball>((p, i) => ({
      position: p.clone(),
      size: 0.105,
      color: new THREE.Color(i % 2 ? "#ff8a6b" : light),
      glow: 0,
      bright: 0.92,
    }));
    return { balls, places };
  }, [light]);
  const spin = useMemo(() => new THREE.Euler(), []);
  const move = () => {
    spin.set(turn.value * 0.22, turn.value * 0.35, 0);
    const breathe = 1 + Math.sin(uniforms.uTime.value * 1.6) * 0.03 + uniforms.uHover.value * 0.12;
    balls.forEach((b, i) => b.position.copy(places[i]).multiplyScalar(breathe).applyEuler(spin));
  };
  return <Balls balls={balls} uniforms={uniforms} move={move} order={0} />;
}

/* ----------------------------------------------------------- electrons */

function Electrons({ planet, uniforms, turn }: PlanetBodyProps & { turn: Turn }) {
  const { accent } = planet.colors;
  const balls = useMemo(
    () =>
      Array.from({ length: ORBITS.length * 2 }, (): Ball => ({
        position: new THREE.Vector3(),
        size: 0.062,
        color: new THREE.Color(accent),
        glow: 0.8,
        bright: 1,
      })),
    [accent],
  );
  const rotation = useMemo(() => new THREE.Quaternion(), []);
  const eye = useMemo(() => new THREE.Vector3(), []);
  const move = () => {
    const arrive = uniforms.uArrive.value;
    eye.copy(uniforms.uEye.value).normalize();
    balls.forEach((ball, i) => {
      const orbit = ORBITS[i >> 1];
      const angle = orbit.start + turn.value * orbit.speed + (i % 2) * Math.PI;
      const distance = DISTANCE * (0.62 + 0.38 * arrive);
      ball.position.set(Math.cos(angle) * distance, 0, Math.sin(angle) * distance);
      ball.position.applyQuaternion(orbitRotation(orbit, arrive, rotation));
      // Dimmer while it is behind the glass.
      const depth = ball.position.dot(eye);
      const aside = Math.sqrt(Math.max(0, ball.position.lengthSq() - depth * depth));
      const hidden = depth < 0 ? 1 - THREE.MathUtils.smoothstep(aside, 0.9, 1.05) : 0;
      ball.bright = 1 - hidden * 0.6;
    });
  };
  return <Balls balls={balls} uniforms={uniforms} move={move} order={4} />;
}

/* -------------------------------------------------------------- orbits */

const orbitVertex = /* glsl */ `
  uniform vec3 uEye;
  uniform float uSize;
  uniform mat3 uTurnBack;
  varying float vAngle, vBehind;
  ${project}
  void main() {
    vec3 at = position * uSize;
    vAngle = uv.x * 6.2831853;
    vec3 eye = normalize(uTurnBack * uEye);
    float depth = dot(at, eye);
    float aside = length(at - eye * depth);
    vBehind = step(depth, 0.0) * (1.0 - smoothstep(0.94, 1.02, aside));
    gl_Position = project(modelViewMatrix * vec4(at, 1.0));
  }
`;

const orbitFragment = /* glsl */ `
  uniform vec3 uLine, uTrail;
  uniform float uAlpha, uElectron, uWay;
  varying float vAngle, vBehind;
  void main() {
    // How far behind the nearest electron? They are half a turn apart.
    float behind = mod((uElectron - vAngle) * uWay, 3.14159265);
    float trail = exp(-behind * 2.4);
    vec3 color = mix(uLine * 0.42, uTrail, trail);
    float alpha = (0.55 + trail * 0.45) * mix(1.0, 0.4, vBehind);
    gl_FragColor = vec4(color * alpha, alpha * 0.6) * uAlpha;
    #include <colorspace_fragment>
  }
`;

function OrbitLine({ planet, uniforms, phone, turn, orbit }: PlanetBodyProps & { turn: Turn; orbit: Orbit }) {
  const { base, accent } = planet.colors;
  const mesh = useRef<THREE.Mesh>(null);
  const circle = useMemo(
    // A torus stands upright, so lay it flat. Its angle then runs the same way as the electron's.
    () => new THREE.TorusGeometry(DISTANCE, phone ? 0.011 : 0.0075, 6, 180).rotateX(Math.PI / 2),
    [phone],
  );
  useEffect(() => () => circle.dispose(), [circle]);
  const material = useShaderMaterial(
    () => ({
      vertexShader: orbitVertex,
      fragmentShader: orbitFragment,
      uniforms: {
        ...uniforms,
        uLine: { value: new THREE.Color(base) },
        uTrail: { value: new THREE.Color(accent) },
        uElectron: { value: 0 },
        uWay: { value: Math.sign(orbit.speed) },
        uSize: { value: 1 },
        uTurnBack: { value: new THREE.Matrix3() },
      },
      ...LIGHT_AND_COVER,
    }),
    [uniforms, base, accent, orbit],
  );
  const matrix = useMemo(() => new THREE.Matrix4(), []);
  useFrame(() => {
    if (uniforms.uAlpha.value === 0 || !mesh.current) return;
    const arrive = uniforms.uArrive.value;
    const u = material.uniforms;
    orbitRotation(orbit, arrive, mesh.current.quaternion);
    u.uTurnBack.value.setFromMatrix4(matrix.makeRotationFromQuaternion(mesh.current.quaternion)).transpose();
    u.uSize.value = 0.62 + 0.38 * arrive;
    u.uElectron.value = orbit.start + turn.value * orbit.speed;
  });
  return <mesh ref={mesh} geometry={circle} material={material} renderOrder={3} frustumCulled={false} />;
}
