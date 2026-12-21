"use client";

import { useEffect, useMemo } from "react";
import { ShaderMaterial, type ShaderMaterialParameters } from "three";

/** Makes a shader material once, and frees its graphics memory at the end. */
export function useShaderMaterial(make: () => ShaderMaterialParameters, deps: unknown[]) {
  const material = useMemo(() => new ShaderMaterial(make()), deps);
  useEffect(() => () => material.dispose(), [material]);
  return material;
}
