import * as THREE from "three";
import { FIELD_OF_VIEW, stops, VIEWING_DISTANCE } from "@/config/journey";

export const LAST_STOP = stops.length - 1;

const path = new THREE.CatmullRomCurve3(
  stops.map((s) => new THREE.Vector3(...s.position)),
  false,
  "centripetal",
);
const tangent = new THREE.Vector3();

/** The height of the view, in world units, at the distance where planets sit. */
export const VIEW_HEIGHT = 2 * VIEWING_DISTANCE * Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2));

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

/** A stand-in for the camera, waiting at a stop. Used to line things up with it. */
export function viewpointAt(stop: number) {
  const object = new THREE.Object3D();
  placeOnPath(object, stop);
  object.updateMatrixWorld();
  return object;
}
