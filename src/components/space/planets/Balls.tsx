"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { SUN } from "./light";
import type { PlanetUniforms } from "./Planet";
import { project } from "./project";
import { LIGHT_AND_COVER } from "./Surface";
import { useShaderMaterial } from "./useShaderMaterial";

export type Ball = {
  position: THREE.Vector3;
  size: number;
  color: THREE.Color;
  /** How strong the halo is. */
  glow: number;
  /** 1 is normal, less is darker. */
  bright: number;
};

const REACH = 3.4; // how far the halo reaches, in ball sizes

const vertexShader = /* glsl */ `
  attribute vec4 aBall; // x, y, z, size
  attribute vec3 aColor;
  attribute vec2 aLook; // halo, brightness
  uniform float uRadius;
  varying vec2 vAt, vLook;
  varying vec3 vColor;
  ${project}
  void main() {
    vAt = position.xy * ${REACH.toFixed(1)};
    vColor = aColor;
    vLook = aLook;
    vec4 view = modelViewMatrix * vec4(aBall.xyz, 1.0);
    view.xy += vAt * aBall.w * uRadius;
    gl_Position = project(view);
  }
`;

// A flat square, shaded to look like a round ball with a halo.
const fragmentShader = /* glsl */ `
  uniform float uAlpha;
  uniform vec3 uSunView;
  varying vec2 vAt, vLook;
  varying vec3 vColor;
  void main() {
    float d = length(vAt);
    float soft = fwidth(d);
    float ball = 1.0 - smoothstep(1.0 - soft, 1.0 + soft, d);
    vec3 out3 = vec3(vAt, sqrt(max(0.0, 1.0 - d * d)));
    float light = max(dot(out3, uSunView), 0.0);
    vec3 color = vColor * (0.24 + 0.86 * light + vLook.x * 0.4);
    color += pow(light, 22.0) * 0.45;
    float halo = pow(max(0.0, 1.0 - d / ${REACH.toFixed(1)}), 5.0) * vLook.x;
    gl_FragColor = vec4(color * ball + vColor * halo * (1.0 - ball), ball);
    gl_FragColor.rgb *= vLook.y;
    gl_FragColor *= uAlpha;
    if (gl_FragColor.a + gl_FragColor.r + gl_FragColor.b < 0.0003) discard;
    #include <colorspace_fragment>
  }
`;

type Props = {
  balls: Ball[];
  uniforms: PlanetUniforms;
  /** Moves the balls. Runs before every frame while the planet is visible. */
  move: (seconds: number) => void;
  order: number;
};

/** A handful of small shaded balls: protons, neutrons and electrons. */
export function Balls({ balls, uniforms, move, order }: Props) {
  const geometry = useMemo(() => {
    const square = new THREE.PlaneGeometry(2, 2);
    const g = new THREE.InstancedBufferGeometry();
    g.index = square.index;
    g.setAttribute("position", square.getAttribute("position"));
    const values = (size: number) =>
      new THREE.InstancedBufferAttribute(new Float32Array(balls.length * size), size).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("aBall", values(4));
    g.setAttribute("aColor", values(3));
    g.setAttribute("aLook", values(2));
    g.instanceCount = balls.length;
    return g;
  }, [balls]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  const material = useShaderMaterial(
    () => ({ vertexShader, fragmentShader, uniforms: { ...uniforms, uSunView: { value: SUN } }, ...LIGHT_AND_COVER }),
    [uniforms],
  );

  const sorted = useMemo(() => [...balls], [balls]);
  useFrame((_, delta) => {
    if (uniforms.uAlpha.value === 0) return;
    move(Math.min(delta, 0.1));
    // Draw the far ones first, so near ones cover them.
    const eye = uniforms.uEye.value;
    sorted.sort((a, b) => a.position.dot(eye) - b.position.dot(eye));
    const { aBall, aColor, aLook } = geometry.attributes as Record<string, THREE.InstancedBufferAttribute>;
    sorted.forEach((ball, i) => {
      const { x, y, z } = ball.position;
      aBall.setXYZW(i, x, y, z, ball.size);
      aColor.setXYZ(i, ball.color.r, ball.color.g, ball.color.b);
      aLook.setXY(i, ball.glow, ball.bright);
    });
    aBall.needsUpdate = aColor.needsUpdate = aLook.needsUpdate = true;
  });

  return <mesh geometry={geometry} material={material} renderOrder={order} frustumCulled={false} />;
}
