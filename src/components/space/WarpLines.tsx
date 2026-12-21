"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { warp } from "@/config/journey";
import type { Flight } from "./CameraRig";
import { FIELD_LENGTH, FIELD_START, moveStar } from "./starField";

// Each line is a flat strip between two points: where the star is now, and
// where it was a moment ago. The strip always faces the camera.
const vertexShader = /* glsl */ `
  attribute vec3 aStar;
  attribute vec3 aColor;
  attribute float aSize;
  uniform float uTravel, uTrail, uAmount, uAspect, uScale, uPixelRatio, uHeight;
  varying vec2 vAt;
  varying vec3 vColor;
  varying float vAlpha;
  ${moveStar}

  void main() {
    vec3 now = moveStar(aStar, uTravel);
    vec4 head = viewMatrix * vec4(now, 1.0);
    vec4 tail = viewMatrix * vec4(now.xy, now.z - uTrail, 1.0);
    vAt = position.xy;
    vColor = aColor;

    // Cut off the part that is behind the camera.
    const float NEAR = -1.0;
    if (head.z > NEAR && tail.z > NEAR) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    if (head.z > NEAR) head = mix(tail, head, (NEAR - tail.z) / (head.z - tail.z));
    if (tail.z > NEAR) tail = mix(head, tail, (NEAR - head.z) / (tail.z - head.z));

    vec4 a = projectionMatrix * head;
    vec4 b = projectionMatrix * tail;
    vec2 along = (a.xy / a.w - b.xy / b.w) * vec2(uAspect, 1.0) + vec2(0.00001);
    vec2 across = normalize(vec2(-along.y, along.x)) / vec2(uAspect, 1.0);

    vec4 here = mix(b, a, position.y);
    float dist = here.w;
    float width = clamp(aSize * uScale / dist * 0.5, 1.8 * uPixelRatio, 7.0 * uPixelRatio);
    here.xy += across * position.x * width / uHeight * 2.0 * here.w;
    gl_Position = here;
    vAlpha = uAmount * (1.0 - smoothstep(70.0, 150.0, dist)) * smoothstep(1.0, 9.0, dist);
  }
`;

const fragmentShader = /* glsl */ `
  varying vec2 vAt;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float side = 1.0 - abs(vAt.x);
    float ends = smoothstep(0.0, 0.7, vAt.y) * smoothstep(1.0, 0.93, vAt.y);
    float alpha = side * side * ends * vAlpha;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(vColor, alpha);
    #include <colorspace_fragment>
  }
`;

/** The stars beside the path, stretched into lines while we warp. */
export function WarpLines({ stars, flight }: { stars: THREE.BufferGeometry; flight: Flight }) {
  const mesh = useRef<THREE.Mesh>(null);
  const warmUp = useRef(3);

  const geometry = useMemo(() => {
    const strip = new THREE.InstancedBufferGeometry();
    // x goes across the line, y from the tail (0) to the head (1).
    strip.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
    strip.setIndex([0, 1, 2, 0, 2, 3]);
    // The same stars as the dots, so each dot turns into its own line.
    const share = (from: string, to: string, size: number) =>
      strip.setAttribute(to, new THREE.InstancedBufferAttribute(stars.getAttribute(from).array, size));
    share("position", "aStar", 3);
    share("color", "aColor", 3);
    share("aSize", "aSize", 1);
    strip.instanceCount = stars.getAttribute("position").count;
    return strip;
  }, [stars]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: {
          uStart: { value: FIELD_START },
          uLength: { value: FIELD_LENGTH },
          uTravel: { value: 0 },
          uTrail: { value: 0 },
          uAmount: { value: 0 },
          uAspect: { value: 1 },
          uScale: { value: 1 },
          uPixelRatio: { value: 1 },
          uHeight: { value: 1 },
        },
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  useFrame(({ camera, size, gl }) => {
    const u = material.uniforms;
    // Draw a few empty frames at the start, so the first warp doesn't stutter.
    mesh.current!.visible = flight.stretch > 0.001 || warmUp.current-- > 0;
    const ratio = gl.getPixelRatio();
    u.uTravel.value = flight.travel;
    u.uTrail.value = flight.speed * warp.starSpeed * warp.trail;
    u.uAmount.value = flight.stretch;
    u.uAspect.value = size.width / size.height;
    u.uPixelRatio.value = ratio;
    u.uHeight.value = size.height * ratio;
    u.uScale.value =
      (size.height * ratio) / (2 * Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov / 2)));
  });

  return <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false} />;
}
