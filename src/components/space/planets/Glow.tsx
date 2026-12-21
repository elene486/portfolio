"use client";

import * as THREE from "three";
import type { PlanetUniforms } from "./Planet";
import { useShaderMaterial } from "./useShaderMaterial";

const SIZE = 2.1; // how far the glow reaches, in planet radii

const vertexShader = /* glsl */ `
  uniform float uRadius;
  varying vec2 vPoint;
  void main() {
    // Always face the camera: move the center, then add the corners flat.
    vPoint = position.xy * ${SIZE.toFixed(1)};
    vec4 center = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    gl_Position = projectionMatrix * (center + vec4(vPoint * uRadius, 0.0, 0.0));
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform float uAlpha, uHover, uStrength, uInside;
  varying vec2 vPoint;
  void main() {
    float d = length(vPoint);
    float fade = clamp((${SIZE.toFixed(1)} - d) / ${(SIZE - 1).toFixed(1)}, 0.0, 1.0);
    // Brighter on the side facing the sun.
    float side = 0.72 + 0.28 * dot(normalize(vPoint + 0.0001), normalize(vec2(-0.62, 0.5)));
    float glow = pow(fade, 2.6) * side * uStrength * (0.42 + uHover * 0.14);
    glow *= mix(uInside, 1.0, smoothstep(0.8, 1.02, d));
    gl_FragColor = vec4(uColor, glow * uAlpha);
    #include <colorspace_fragment>
  }
`;

type Props = {
  color: string;
  uniforms: PlanetUniforms;
  strength: number;
  /** How much of the glow shows through the planet. Only matters for glass. */
  inside: number;
};

/** A soft halo: one flat square behind the planet, much cheaper than blur. */
export function Glow({ color, uniforms, strength, inside }: Props) {
  const material = useShaderMaterial(
    () => ({
      vertexShader,
      fragmentShader,
      uniforms: { ...uniforms, uColor: { value: new THREE.Color(color) }, uStrength: { value: strength }, uInside: { value: inside } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
    [uniforms, color, strength, inside],
  );
  return (
    <mesh renderOrder={1} frustumCulled={false} material={material}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}
