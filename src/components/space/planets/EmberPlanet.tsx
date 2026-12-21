"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { seededRandom } from "@/lib/random";
import type { PlanetBodyProps } from "./Planet";
import { project } from "./project";
import { Surface } from "./Surface";
import { useShaderMaterial } from "./useShaderMaterial";

/** Cooked: a dark crust with heat showing through the cracks. */
export function EmberPlanet(props: PlanetBodyProps) {
  return (
    <>
      <Surface {...props} shader={crust} />
      <Sparks {...props} />
    </>
  );
}

const crust = /* glsl */ `
  vec3 hash3(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.xxy + p.yxx) * p.zyx);
  }

  // Scatter points in space. Every place belongs to its nearest point, and the
  // borders between neighbors are the cracks. x: distance to the border,
  // y: a random number for this plate.
  vec2 plates(vec3 x) {
    vec3 cell = floor(x), f = fract(x);
    float nearest = 9.0, second = 9.0, id = 0.0;
    for (int k = -1; k <= 1; k++)
    for (int j = -1; j <= 1; j++)
    for (int i = -1; i <= 1; i++) {
      vec3 g = vec3(i, j, k);
      vec3 h = hash3(cell + g);
      float d = length(g + h * 0.9 - f);
      if (d < nearest) { second = nearest; nearest = d; id = h.x; }
      else if (d < second) second = d;
    }
    return vec2(second - nearest, id);
  }

  void main() {
    vec3 p = normalize(vPoint);
    vec3 q = spin(p, uTime * 0.035);

    float rough = fbm(q * 3.4);
    vec2 plate = plates(q * 2.0 + (rough - 0.48) * 0.75);
    float border = plate.x;

    // Heat drifts around under the crust, so some cracks glow and others cool.
    float heat = smoothstep(0.28, 0.72, noise(q * 1.7 + vec3(0.0, uTime * 0.09, uTime * 0.05)));
    heat = mix(0.12, 1.0, heat) * mix(0.35, 1.0, uArrive) * (1.0 + uHover * 0.5);

    float grain = fbm(q * 9.0 + 4.0);
    vec3 color = mix(uDark, uBase, smoothstep(0.25, 0.7, rough));
    color = mix(color, uLight, smoothstep(0.42, 0.78, grain) * 0.55);
    color *= 0.75 + plate.y * 0.5;
    color *= mix(0.35, 1.0, smoothstep(0.02, 0.2, border)); // plates curve down at the cracks

    float day = smoothstep(-0.25, 0.9, dot(p, uSun));
    vec3 lit = mix(uDark * 0.22, color * 1.75, day);

    // The heat makes its own light, so it also shines on the night side.
    float crack = smoothstep(0.03 + 0.045 * heat, 0.008, border);
    float core = smoothstep(0.026 * heat, 0.0, border);
    vec3 ember = uGlowColor * vec3(0.95, 0.42, 0.3); // the same orange, but cooler
    lit += ember * exp(-border * 10.0) * heat * heat * 0.6;
    lit = mix(lit, mix(ember * 0.55, uGlowColor, smoothstep(0.2, 0.95, heat)), crack * min(1.0, 0.45 + heat * 0.6));
    lit += uAccent * core * heat * heat * 0.7;

    float edge = edgeOf(p);
    lit += ember * pow(edge, 3.0) * (0.15 + day * 0.5);
    gl_FragColor = vec4(lit, uAlpha);
    #include <colorspace_fragment>
  }
`;

const sparkVertex = /* glsl */ `
  attribute vec3 aFrom;
  attribute vec2 aSeed;
  uniform float uTime, uRadius, uHover, uArrive;
  varying vec2 vAt;
  varying float vAge;
  ${project}
  void main() {
    // Each spark leaves the ground, slows down, cools and starts over.
    vAge = fract(uTime * (0.07 + aSeed.x * 0.09) + aSeed.y);
    float height = 1.0 + (1.0 - pow(1.0 - vAge, 2.0)) * (0.25 + aSeed.x * 0.42) * mix(0.5, 1.0, uArrive);
    vec3 sway = vec3(sin(uTime * 0.9 + aSeed.y * 40.0), 0.0, cos(uTime * 0.7 + aSeed.x * 50.0));
    vec3 at = aFrom * height + sway * vAge * 0.09 + vec3(0.0, vAge * vAge * 0.16, 0.0);
    vec4 view = modelViewMatrix * vec4(at, 1.0);
    vAt = position.xy;
    float size = (0.008 + pow(aSeed.x, 4.0) * 0.022) * (1.0 - vAge * 0.55) * (1.0 + uHover * 0.35);
    view.xy += position.xy * size * 4.0 * uRadius;
    gl_Position = project(view);
  }
`;

const sparkFragment = /* glsl */ `
  uniform vec3 uHot, uCool;
  uniform float uAlpha;
  varying vec2 vAt;
  varying float vAge;
  void main() {
    float d = length(vAt);
    float shape = smoothstep(0.3, 0.16, d) + pow(max(0.0, 1.0 - d), 3.0) * 0.4;
    float life = smoothstep(0.0, 0.12, vAge) * smoothstep(1.0, 0.55, vAge);
    float alpha = shape * life * uAlpha;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(mix(uHot, uCool, vAge), alpha);
    #include <colorspace_fragment>
  }
`;

/** Small sparks that rise off the ground. */
function Sparks({ planet, uniforms, phone }: PlanetBodyProps) {
  const { accent, glow } = planet.colors;
  const geometry = useMemo(() => {
    const random = seededRandom(451);
    const count = phone ? 60 : 150;
    const from = new Float32Array(count * 3);
    const seeds = Float32Array.from({ length: count * 2 }, random);
    const direction = new THREE.Vector3();
    for (let i = 0; i < count; i++) direction.set(random() - 0.5, random() - 0.5, random() - 0.5).normalize().toArray(from, i * 3);
    const square = new THREE.PlaneGeometry(2, 2);
    const g = new THREE.InstancedBufferGeometry();
    g.index = square.index;
    g.setAttribute("position", square.getAttribute("position"));
    g.setAttribute("aFrom", new THREE.InstancedBufferAttribute(from, 3));
    g.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds, 2));
    g.instanceCount = count;
    return g;
  }, [phone]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const material = useShaderMaterial(
    () => ({
      vertexShader: sparkVertex,
      fragmentShader: sparkFragment,
      uniforms: { ...uniforms, uHot: { value: new THREE.Color(accent) }, uCool: { value: new THREE.Color(glow).multiply(new THREE.Color(1, 0.35, 0.2)) } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
    [uniforms, accent, glow],
  );
  return <mesh geometry={geometry} material={material} renderOrder={2} frustumCulled={false} />;
}
