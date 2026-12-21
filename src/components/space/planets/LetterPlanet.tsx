"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { ALPHABET, DOT, drawAlphabet, SHEET } from "@/lib/glyphs";
import { seededRandom } from "@/lib/random";
import { noise } from "./noise";
import type { PlanetBodyProps } from "./Planet";
import { project } from "./project";
import { useShaderMaterial } from "./useShaderMaterial";

/** Georgian Shades: a warm coral planet with a ring of Georgian letters. */
export function LetterPlanet(props: PlanetBodyProps) {
  return (
    <>
      <Surface {...props} />
      <LetterRing {...props} />
    </>
  );
}

/* ------------------------------------------------------------- surface */

const surfaceVertex = /* glsl */ `
  varying vec3 vPoint;
  ${project}
  void main() {
    vPoint = position; // On a ball of radius 1, this is also the direction out.
    gl_Position = project(modelViewMatrix * vec4(position, 1.0));
  }
`;

const surfaceFragment = /* glsl */ `
  uniform vec3 uLight, uBase, uDark, uGlowColor, uSun, uEye;
  uniform float uTime, uAlpha, uHover;
  varying vec3 vPoint;
  ${noise}

  void main() {
    vec3 p = normalize(vPoint);

    // Spin the pattern, not the ball, so the light stays where it is.
    float turn = uTime * 0.045;
    float c = cos(turn), s = sin(turn);
    vec3 q = vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x);

    // Bands of cloud, bent out of shape by noise.
    float swirl = fbm(q * vec3(1.8, 3.2, 1.8) + vec3(0.0, uTime * 0.012, 0.0));
    float height = q.y + (swirl - 0.48) * 0.34;
    float bands = sin(height * 11.5 + sin(height * 4.0) * 1.2) * 0.5 + 0.5;
    float fine = fbm(vec3(q.x * 2.5, height * 13.0, q.z * 2.5));

    vec3 color = mix(uBase, uLight, smoothstep(0.55, 1.0, bands) * 0.5);
    color = mix(color, uDark, smoothstep(0.42, 0.0, bands) * 0.46);
    color = mix(color, uLight, smoothstep(0.52, 0.8, fine) * 0.3);
    color = mix(color, uDark, smoothstep(0.75, 1.0, abs(p.y)) * 0.3); // poles

    // One soft storm.
    vec3 stormCenter = normalize(vec3(0.35, -0.38, 0.85));
    float storm = length((q - stormCenter) * vec3(1.0, 2.1, 1.0)) + (swirl - 0.48) * 0.12;
    color = mix(color, uLight * 1.05, smoothstep(0.3, 0.14, storm) * 0.7);
    color = mix(color, uBase * 0.82, smoothstep(0.13, 0.05, storm) * 0.6);

    // Soft light that wraps a little around to the night side.
    float light = dot(p, uSun);
    float day = smoothstep(-0.28, 0.9, light);
    vec3 night = uDark * 0.16 + vec3(0.004, 0.008, 0.03);
    vec3 lit = mix(night, color * 1.08, day);
    // Extra warmth where day turns to night.
    lit += uBase * smoothstep(0.42, 0.0, abs(light - 0.05)) * 0.07;

    // The ring's shadow: follow the light back to the ring's flat plane.
    float along = -p.y / (abs(uSun.y) < 0.001 ? 0.001 : uSun.y);
    float ringAt = length((p + uSun * along).xz);
    float inRing = smoothstep(1.26, 1.36, ringAt) * smoothstep(1.74, 1.62, ringAt) * step(0.0, along);
    lit *= 1.0 - inRing * 0.3 * day;

    // A thin line of atmosphere along the edge.
    float edge = 1.0 - max(dot(p, normalize(uEye - p)), 0.0);
    lit += mix(uGlowColor, uLight, 0.45) * pow(edge, 3.2) * (0.12 + day * 0.75);
    lit *= 1.0 + uHover * 0.08;

    gl_FragColor = vec4(lit, uAlpha);
    #include <colorspace_fragment>
  }
`;

function Surface({ planet, uniforms, phone }: PlanetBodyProps) {
  const { light, base, dark, glow } = planet.colors;
  const material = useShaderMaterial(
    () => ({
      vertexShader: surfaceVertex,
      fragmentShader: surfaceFragment,
      defines: { OCTAVES: phone ? 3 : 5 }, // less fine detail on phones
      uniforms: {
        ...uniforms,
        uLight: { value: new THREE.Color(light) },
        uBase: { value: new THREE.Color(base) },
        uDark: { value: new THREE.Color(dark) },
        uGlowColor: { value: new THREE.Color(glow) },
      },
      transparent: true,
    }),
    [uniforms, phone, light, base, dark, glow],
  );
  return (
    <mesh renderOrder={0} material={material}>
      <sphereGeometry args={[1, 96, 64]} />
    </mesh>
  );
}

/* ---------------------------------------------------------------- ring */

const ringVertex = /* glsl */ `
  attribute vec4 aPlace; // angle, distance, height, size
  attribute vec3 aLook;  // which letter, random number, brightness
  uniform float uTime, uSpin, uArrive, uHover, uRadius;
  uniform vec3 uSun;
  varying vec2 vUv;
  varying float vLight, vSeed;
  ${project}

  void main() {
    float seed = aLook.y;

    // Inner letters travel faster than outer ones, as in real rings.
    float angle = aPlace.x + uSpin * pow(1.5 / aPlace.y, 1.5);
    // The letters start out scattered and gather into a ring as you arrive.
    float scatter = (1.0 - uArrive) * (0.4 + seed * 1.9);
    angle += scatter * (seed - 0.5) * 2.0;
    // Under the mouse, a wave runs around the ring.
    float wave = sin(angle * 3.0 - uTime * 4.0) * uHover;
    float distance = aPlace.y + scatter + wave * 0.025;
    float height = aPlace.z + scatter * sin(seed * 60.0) * 0.6
      + sin(uTime * 0.7 + seed * 40.0) * 0.012 + wave * 0.055;
    vec3 center = vec3(cos(angle) * distance, height, sin(angle) * distance);

    // Is the planet between this letter and the sun?
    float toSun = dot(center, uSun);
    float offLine = length(center - uSun * toSun);
    float shadow = smoothstep(0.1, -0.3, toSun) * smoothstep(1.06, 0.86, offLine);
    vLight = aLook.z * mix(1.0, 0.22, shadow);

    // Letters face the camera but lean along the ring, so they stay readable.
    vec4 view = modelViewMatrix * vec4(center, 1.0);
    vec2 along = (modelViewMatrix * vec4(-sin(angle), 0.0, cos(angle), 0.0)).xy;
    if (along.x < 0.0) along = -along;
    float lean = atan(along.y, along.x + 0.0001) * smoothstep(0.1, 0.7, along.x / uRadius);
    lean += sin(uTime * 0.9 + seed * 50.0) * 0.07 + scatter * (seed - 0.5) * 2.5;
    float size = aPlace.w * uRadius * (1.0 + uHover * 0.1);
    // Shrink letters at the two ends, where the ring turns and they crowd.
    size *= mix(0.6, 1.0, smoothstep(0.0, 0.65, along.x / uRadius));
    vec2 corner = position.xy * size;
    view.xy += mat2(cos(lean), sin(lean), -sin(lean), cos(lean)) * corner;

    // The far side of the ring is a little dimmer.
    vec4 middle = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vLight *= mix(0.5, 1.0, smoothstep(-1.2, 0.6, (view.z - middle.z) / uRadius));

    float cell = aLook.x;
    vec2 where = vec2(mod(cell, SHEET), floor(cell / SHEET));
    vUv = (where + vec2(uv.x, 1.0 - uv.y)) / SHEET;
    vUv.y = 1.0 - vUv.y;
    vSeed = seed;
    gl_Position = project(view);
  }
`;

const ringFragment = /* glsl */ `
  uniform sampler2D uLetters;
  uniform vec3 uGold, uPale, uCoral;
  uniform float uAlpha, uHover;
  varying vec2 vUv;
  varying float vLight, vSeed;
  void main() {
    float shape = texture2D(uLetters, vUv).a;
    if (shape < 0.02) discard;
    vec3 color = mix(uGold, uPale, smoothstep(0.55, 1.0, vSeed) * 0.7);
    color = mix(color, uCoral, step(vSeed, 0.12) * 0.6);
    color *= 0.35 + 0.75 * min(vLight, 1.0) + uHover * 0.12;
    gl_FragColor = vec4(color, shape * uAlpha * mix(0.35, 1.0, min(vLight, 1.0)));
    #include <colorspace_fragment>
  }
`;

/** Three lanes of letters and a sprinkle of dust. */
function makeRing(phone: boolean) {
  const random = seededRandom(33);
  const places: number[] = [];
  const looks: number[] = [];
  const add = (angle: number, distance: number, height: number, size: number, cell: number, bright: number) => {
    places.push(angle, distance, height, size);
    looks.push(cell, random(), bright);
  };
  const spread = (amount: number) => (random() - 0.5) * amount;
  const turn = Math.PI * 2;

  // The main lane is the whole alphabet in order, reading left to right.
  const count = ALPHABET.length;
  for (let i = 0; i < count; i++) add(turn * (0.47 - i / count), 1.5, 0, 0.27, i, 1);
  // Smaller letters in a random order on either side of it.
  const lane = (n: number, distance: number, size: number, bright: number) => {
    for (let i = 0; i < n; i++) {
      add((turn * (i + spread(0.5))) / n, distance + spread(0.05), spread(0.05), size * (0.85 + random() * 0.3), Math.floor(random() * count), bright);
    }
  };
  lane(phone ? 22 : 34, 1.31, 0.115, 0.55);
  lane(phone ? 28 : 44, 1.7, 0.125, 0.55);
  // Dust.
  for (let i = 0; i < (phone ? 110 : 320); i++) {
    add(random() * turn, 1.24 + random() * 0.56, spread(0.05), 0.01 + random() ** 3 * 0.024, DOT, 0.3 + random() * 0.5);
  }

  const square = new THREE.PlaneGeometry(1, 1);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = square.index;
  geometry.setAttribute("position", square.getAttribute("position"));
  geometry.setAttribute("uv", square.getAttribute("uv"));
  geometry.setAttribute("aPlace", new THREE.InstancedBufferAttribute(new Float32Array(places), 4));
  geometry.setAttribute("aLook", new THREE.InstancedBufferAttribute(new Float32Array(looks), 3));
  geometry.instanceCount = looks.length / 3;
  return geometry;
}

function LetterRing({ planet, uniforms, phone }: PlanetBodyProps) {
  const { accent, base } = planet.colors;
  const geometry = useMemo(() => makeRing(phone), [phone]);
  const letters = useMemo(() => drawAlphabet(), []);
  const spin = useMemo(() => ({ value: 0 }), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => letters.dispose(), [letters]);

  const material = useShaderMaterial(
    () => ({
      vertexShader: ringVertex,
      fragmentShader: ringFragment,
      defines: { SHEET: SHEET.toFixed(1) },
      uniforms: {
        ...uniforms,
        uSpin: spin,
        uLetters: { value: letters },
        uGold: { value: new THREE.Color(accent) },
        uPale: { value: new THREE.Color("#fff0cf") },
        uCoral: { value: new THREE.Color(base) },
      },
      transparent: true,
      depthWrite: false,
    }),
    [uniforms, spin, letters, accent, base],
  );

  // Add to the angle bit by bit, so speeding up on hover never makes it jump.
  useFrame((_, delta) => {
    spin.value += Math.min(delta, 0.1) * (0.07 + uniforms.uHover.value * 0.3);
  });

  return <mesh geometry={geometry} material={material} renderOrder={2} frustumCulled={false} />;
}
