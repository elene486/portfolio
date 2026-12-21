"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";

const SpaceScene = dynamic(() => import("./SpaceScene"), { ssr: false });

/**
 * The background behind every page. It starts as the plain drawn sky, then
 * swaps to 3D once the page has settled. If anything goes wrong, the drawn
 * sky simply stays.
 */
export function Space({ children }: { children: ReactNode }) {
  const [state, setState] = useState<"waiting" | "loading" | "ready" | "off">("waiting");
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const start = () => setState(canRun3D() ? "loading" : "off");
    // Let the browser finish showing the text first. Safari has no idle callback.
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(start, { timeout: 1500 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(start, 300);
    return () => clearTimeout(id);
  }, []);

  const ready = state === "ready";
  const off = state === "off";
  useEffect(() => {
    document.documentElement.toggleAttribute("data-no-3d", off);
    document.documentElement.toggleAttribute("data-space", ready);
    document.documentElement.toggleAttribute("data-planets-3d", ready && !reducedMotion);
  }, [ready, off, reducedMotion]);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh bg-linear-to-b from-navy-950 to-navy-900"
    >
      <div className={`absolute inset-0 transition-opacity duration-1000 ${ready ? "opacity-0" : "opacity-100"}`}>
        {children}
      </div>
      {(state === "loading" || ready) && (
        <div className={`absolute inset-0 transition-opacity duration-1000 ${ready ? "opacity-100" : "opacity-0"}`}>
          <Fallback onError={() => setState("off")}>
            <SpaceScene
              reducedMotion={reducedMotion}
              onReady={() => setState("ready")}
              onLost={() => setState("off")}
            />
          </Fallback>
        </div>
      )}
    </div>
  );
}

function canRun3D() {
  const connection = (navigator as { connection?: { saveData?: boolean } }).connection;
  if (connection?.saveData) return false;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext(); // Free it again.
    return gl !== null;
  } catch {
    return false;
  }
}

const REDUCED = "(prefers-reduced-motion: reduce)";
function useReducedMotion() {
  return useSyncExternalStore(
    (changed) => {
      const query = window.matchMedia(REDUCED);
      query.addEventListener("change", changed);
      return () => query.removeEventListener("change", changed);
    },
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );
}

/** React's way to catch a crash in part of the page. It has to be a class. */
class Fallback extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
