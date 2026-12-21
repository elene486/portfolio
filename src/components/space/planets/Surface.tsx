"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { noise } from "./noise";
import type { PlanetBodyProps } from "./Planet";
import { project } from "./project";
import { useShaderMaterial } from "./useShaderMaterial";

const vertexShader = /* glsl */ `
  varying vec3 vPoint;
  ${project}
  void main() {
    vPoint = position; // On a ball of radius 1, this is also the direction out.
    gl_Position = project(modelViewMatrix * vec4(position, 1.0));
  }
`;

// Everything a planet's own shader can use.
const shared = /* glsl */ `
  uniform vec3 uLight, uBase, uDark, uAccent, uGlowColor, uSun, uEye;
  uniform float uTime, uAlpha, uHover, uArrive;
  varying vec3 vPoint;
  ${noise}

  // Spin the pattern, not the ball, so the light stays where it is.
  vec3 spin(vec3 p, float turn) {
    float c = cos(turn), s = sin(turn);
    return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x);
  }
  // 0 in the middle of the planet, 1 at its edge, as seen by the camera.
  float edgeOf(vec3 p) {
    return 1.0 - max(dot(p, normalize(uEye - p)), 0.0);
  }
`;

/** Lets a see-through surface both darken what is behind it and add light. */
export const LIGHT_AND_COVER = {
  transparent: true,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
} as const;

type Props = PlanetBodyProps & {
  /** The part of the shader that is different for each planet. */
  shader: string;
  /** More values for that shader. Must be the same object on every render. */
  extra?: Record<string, THREE.IUniform>;
  glass?: boolean;
};

/** The ball itself. Each planet brings its own shader to paint it. */
export function Surface({ planet, uniforms, phone, shader, extra, glass = false }: Props) {
  const { light, base, dark, accent, glow } = planet.colors;
  const ball = useMemo(() => new THREE.SphereGeometry(1, 96, 64), []);
  useEffect(() => () => ball.dispose(), [ball]);
  const material = useShaderMaterial(
    () => ({
      vertexShader,
      fragmentShader: shared + shader,
      defines: { OCTAVES: phone ? 3 : 5 }, // less fine detail on phones
      uniforms: {
        ...uniforms,
        ...extra,
        uLight: { value: new THREE.Color(light) },
        uBase: { value: new THREE.Color(base) },
        uDark: { value: new THREE.Color(dark) },
        uAccent: { value: new THREE.Color(accent) },
        uGlowColor: { value: new THREE.Color(glow) },
      },
      ...(glass ? LIGHT_AND_COVER : { transparent: true }),
    }),
    [uniforms, extra, phone, shader, glass, light, base, dark, accent, glow],
  );
  return <mesh geometry={ball} material={material} renderOrder={glass ? 2 : 0} />;
}
