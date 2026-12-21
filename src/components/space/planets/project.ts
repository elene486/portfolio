/**
 * Cameras stretch round things near the edge of the picture into eggs.
 * This draws the planet as if it were in the middle, where it is perfectly
 * round, and then slides the result to where it belongs.
 */
export const project = /* glsl */ `
  vec4 project(vec4 view) {
    vec4 middle = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vec4 middleOnScreen = projectionMatrix * middle;
    vec4 result = projectionMatrix * vec4(view.xy - middle.xy, view.z, 1.0);
    result.xy += middleOnScreen.xy / middleOnScreen.w * result.w;
    return result;
  }
`;
