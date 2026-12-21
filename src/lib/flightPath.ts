import * as THREE from "three";
import { stops } from "@/config/journey";

export const LAST_STOP = stops.length - 1;

const path = new THREE.CatmullRomCurve3(
  stops.map((s) => new THREE.Vector3(...s.position)),
  false,
  "centripetal",
);
const tangent = new THREE.Vector3();

/**
 * Puts an object (usually the camera) on the flight path.
 * at: 0 is the first stop, 1 the second, and 1.5 is halfway between them.
 */
export function placeOnPath(object: THREE.Object3D, at: number) {
  path.getPoint(at / LAST_STOP, object.position);
  path.getTangent(at / LAST_STOP, tangent);
  // Turn halfway into the curve, like a passenger looking out of the front.
  const turn = Math.atan2(-tangent.x, -tangent.z);
  object.rotation.set(tangent.y * 0.4, turn * 0.5, turn * 0.15, "YXZ");
}
