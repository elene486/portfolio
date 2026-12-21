"use client";

import { useEffect, useState } from "react";
import { Vector3 } from "three";

/** The mouse position from -1 to 1. z is 1 while a real mouse is on the page. */
export function useMouse(enabled: boolean) {
  const [mouse] = useState(() => new Vector3());
  useEffect(() => {
    if (!enabled) return;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouse.set((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2, 1);
    };
    const leave = () => mouse.setZ(0);
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, [enabled, mouse]);
  return mouse;
}
