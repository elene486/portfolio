"use client";

import { createRoot, extend, type ReconcilerRoot, type RenderProps, type Size } from "@react-three/fiber";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Group, InstancedMesh, Mesh, PlaneGeometry, Points } from "three";
import { Fallback } from "./Fallback";

// The parts of Three.js we use as tags, like <mesh>. A new tag has to be added here.
extend({ Group, InstancedMesh, Mesh, PlaneGeometry, Points });

type Props = Omit<RenderProps<HTMLCanvasElement>, "size"> & { children: ReactNode; onError: () => void };

/**
 * A small version of React Three Fiber's own <Canvas>. That one brings all of
 * Three.js along. This one only brings what we use, so phones download less.
 */
export function SpaceCanvas({ children, onError, ...settings }: Props) {
  const holder = useRef<HTMLDivElement>(null);
  const root = useRef<ReconcilerRoot<HTMLCanvasElement> | null>(null);
  const [size, setSize] = useState<Size | null>(null);

  useLayoutEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.style.display = "block";
    holder.current!.append(canvas);
    root.current = createRoot(canvas);
    const watch = new ResizeObserver(([{ contentRect: box }]) => {
      if (box.width > 0 && box.height > 0) setSize({ width: box.width, height: box.height, top: 0, left: 0 });
    });
    watch.observe(holder.current!);
    return () => {
      watch.disconnect();
      root.current?.unmount();
      root.current = null;
      canvas.remove();
    };
  }, []);

  // Pass every change on to the 3D scene.
  useLayoutEffect(() => {
    if (!size || !root.current) return;
    root.current.configure({ ...settings, size }).catch(onError);
    if (root.current.ready.status === "fulfilled") root.current.render(<Fallback onError={onError}>{children}</Fallback>);
  });

  return <div ref={holder} className="size-full overflow-hidden" />;
}
