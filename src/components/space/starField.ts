import { stops } from "@/config/journey";

/** The stars beside the path fill a long tunnel, from here... */
export const FIELD_START = stops[0].position[2] + 10;
/** ...to this far past the last stop. */
export const FIELD_LENGTH = FIELD_START - stops[stops.length - 1].position[2] + 160;

/**
 * During a warp the stars move and the camera stays. A star that leaves the
 * tunnel at one end comes back in at the other, so they never run out.
 */
export const moveStar = /* glsl */ `
  uniform float uStart, uLength;
  vec3 moveStar(vec3 star, float travel) {
    return vec3(star.xy, uStart - mod(uStart - star.z - travel, uLength));
  }
`;
