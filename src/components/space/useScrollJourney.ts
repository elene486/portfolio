"use client";

import { invalidate } from "@react-three/fiber";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { stops } from "@/config/journey";
import type { PlanetId } from "@/config/planets";
import { journey, measureSpots } from "@/lib/journey";

gsap.registerPlugin(ScrollTrigger);
// Phone browsers resize the page when the address bar hides. Ignore that.
ScrollTrigger.config({ ignoreMobileResize: true });

const ease = gsap.parseEase("sine.inOut");
const FADE_MS = 300;

/**
 * Turns scrolling into a position on the flight path.
 *
 * Lenis smooths the scrolling. ScrollTrigger measures how far each section
 * has come up the screen, from 0 to 1. Adding those up gives the position:
 * two sections fully arrived plus half of the third is 2.5.
 */
export function useScrollJourney(reducedMotion: boolean) {
  const pathname = usePathname();
  const lenis = useRef<Lenis | null>(null);
  const [fading, setFading] = useState(false);

  // Smooth scrolling, and smooth menu jumps.
  useEffect(() => {
    if (reducedMotion) return;
    const smooth = new Lenis({ lerp: 0.11 });
    lenis.current = smooth;
    smooth.on("scroll", ScrollTrigger.update);
    const tick = (seconds: number) => smooth.raf(seconds * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const jump = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element).closest?.("a");
      if (!link?.hash || link.origin !== location.origin || link.pathname !== location.pathname) return;
      const section = document.querySelector<HTMLElement>(link.hash);
      if (!section?.matches("section")) return;
      e.preventDefault(); // Stops the browser and Next.js from jumping there.
      if (link.hash !== location.hash) history.pushState(null, "", link.hash);
      const screens = Math.abs(section.getBoundingClientRect().top) / window.innerHeight;
      smooth.scrollTo(section.offsetTop, {
        duration: Math.min(1 + screens * 0.25, 2.4),
        easing: gsap.parseEase("power2.inOut"),
      });
      // Move the keyboard along too, so Tab continues from the new section.
      section.tabIndex = -1;
      section.focus({ preventScroll: true });
    };
    document.addEventListener("click", jump, true);

    return () => {
      document.removeEventListener("click", jump, true);
      gsap.ticker.remove(tick);
      smooth.destroy();
      lenis.current = null;
    };
  }, [reducedMotion]);

  // Keep the 3D planets lined up with the page, and notice when one is hovered.
  // Measure before the new page is drawn, so the planet is never a frame behind.
  useLayoutEffect(() => {
    measureSpots();
    journey.openedAt = performance.now();
    journey.hovered = null;
  }, [pathname]);
  useEffect(() => {
    const hover = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const planet = (e.target as Element).closest?.<HTMLElement>("[data-planet]");
      journey.hovered = (planet?.dataset.planet as PlanetId) ?? null;
    };
    document.addEventListener("pointerover", hover);
    ScrollTrigger.addEventListener("refresh", measureSpots); // after a resize
    document.fonts.ready.then(() => ScrollTrigger.refresh());
    return () => {
      document.removeEventListener("pointerover", hover);
      ScrollTrigger.removeEventListener("refresh", measureSpots);
    };
  }, [pathname]);

  // Follow the scroll on the home page, or wait at one planet on its own page.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const goTo = (position: number) => {
      if (!reducedMotion) {
        journey.target = position;
        return;
      }
      // Reduced motion: no flying. Fade out, move, and fade back in.
      const nearest = Math.round(position);
      if (nearest === journey.target) return;
      clearTimeout(timer);
      setFading(true);
      timer = setTimeout(() => {
        journey.target = nearest;
        invalidate(); // Draw one new frame.
        setFading(false);
      }, FADE_MS);
    };

    // Forget any leftover scrolling from the page we came from.
    lenis.current?.stop();
    lenis.current?.start();

    if (pathname !== "/") {
      goTo(Math.max(0, stops.findIndex((s) => pathname === `/projects/${s.id}`)));
      return () => clearTimeout(timer);
    }

    const arrived = stops.map(() => 0);
    const update = () => goTo(arrived.reduce((sum, p) => sum + ease(p), 0));
    const triggers = stops.slice(1).map((stop, i) =>
      ScrollTrigger.create({
        trigger: `#${stop.id}`,
        start: "top bottom",
        end: "top top",
        onUpdate: (self) => {
          arrived[i + 1] = self.progress;
          update();
        },
        onRefresh: (self) => {
          arrived[i + 1] = self.progress;
          update();
        },
      }),
    );
    return () => {
      clearTimeout(timer);
      triggers.forEach((t) => t.kill());
    };
  }, [pathname, reducedMotion]);

  return { fading, still: reducedMotion };
}
