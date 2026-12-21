"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { useState } from "react";
import { projects } from "@/config/content";
import { FIELD_OF_VIEW, stars } from "@/config/journey";
import { CameraRig, type Flight } from "./CameraRig";
import { ConstellationStars } from "./ConstellationStars";
import { Planet } from "./planets/Planet";
import { SpaceCanvas } from "./SpaceCanvas";
import { Stars } from "./Stars";
import { useMouse } from "./useMouse";
import { useScrollJourney } from "./useScrollJourney";

type Props = {
  reducedMotion: boolean;
  onReady: () => void;
  onLost: () => void;
};

/** Everything 3D. Loaded on its own, after the text is already on screen. */
export default function SpaceScene({ reducedMotion, onReady, onLost }: Props) {
  const [phone] = useState(() => window.matchMedia("(max-width: 767px), (pointer: coarse)").matches);
  const [flight] = useState<Flight>(() => ({ at: null, calm: 0, speed: 0, travel: 0, stretch: 0 }));
  const maxRatio = phone ? stars.phone.maxPixelRatio : stars.desktop.maxPixelRatio;
  const [ratio, setRatio] = useState(() => Math.min(window.devicePixelRatio, maxRatio));
  const { fading, still } = useScrollJourney(reducedMotion);
  const mouse = useMouse(!still);

  return (
    <div className={`size-full transition-opacity duration-300 ${fading ? "opacity-0" : "opacity-100"}`}>
      <SpaceCanvas
        onError={onLost}
        dpr={ratio}
        frameloop={still ? "demand" : "always"}
        camera={{ fov: FIELD_OF_VIEW, near: 0.1, far: 1000 }}
        gl={{ antialias: true, alpha: true, stencil: false, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener("webglcontextlost", onLost, { once: true });
          onReady();
        }}
      >
        {/* If the frame rate drops, draw fewer pixels. */}
        {!still && <PerformanceMonitor onDecline={() => setRatio((r) => Math.max(0.75, r * 0.75))} />}
        <CameraRig flight={flight} mouse={mouse} still={still} />
        {/* With reduced motion the drawn planets stay, and scroll with the page. */}
        {!still && projects.map(({ id }) => <Planet key={id} id={id} flight={flight} mouse={mouse} phone={phone} />)}
        {!still && <ConstellationStars flight={flight} />}
        <Stars flight={flight} mouse={mouse} phone={phone} still={still} />
      </SpaceCanvas>
    </div>
  );
}
