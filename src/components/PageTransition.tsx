"use client";

import { usePathname } from "next/navigation";
import { Component, type ReactNode } from "react";
import { warp as config } from "@/config/journey";
import { projects } from "@/config/content";
import type { PlanetId } from "@/config/planets";
import { poseDuringWarp, startWarp, type Pose } from "@/lib/warp";

/**
 * Plays the warp when the page changes. The page change itself stays completely
 * normal, so links, the back button and the keyboard work as always. This only
 * takes a copy of the old page, fades it out, and fades the new page in.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return <Transition pathname={usePathname()}>{children}</Transition>;
}

type Props = { pathname: string; children: ReactNode };
type OldPage = { copy: HTMLElement; planet: PlanetId | null; poses: Map<string, Pose> };

const projectIn = (pathname: string) => projects.findIndex((p) => pathname === `/projects/${p.id}`);

// A class, because only classes can look at the page right before it changes.
class Transition extends Component<Props> {
  /** The scroll position the visitor last saw. */
  private scroll = 0;
  private goingBack = false;
  private removeCopy?: () => void;

  componentDidMount() {
    this.scroll = window.scrollY;
    window.addEventListener("scroll", this.onScroll, { passive: true });
    window.addEventListener("popstate", this.onPopState);
  }
  componentWillUnmount() {
    window.removeEventListener("scroll", this.onScroll);
    window.removeEventListener("popstate", this.onPopState);
    this.removeCopy?.();
  }
  private onScroll = () => {
    if (!this.goingBack) this.scroll = window.scrollY;
  };
  // The browser may move the scroll position before the old page is gone.
  private onPopState = () => {
    this.goingBack = true;
    setTimeout(() => (this.goingBack = false), 400);
  };

  /** Runs just before the old page is replaced. */
  getSnapshotBeforeUpdate(before: Props): OldPage | null {
    const main = document.getElementById("main");
    if (before.pathname === this.props.pathname || !main) return null;
    const scroll = this.goingBack ? this.scroll : window.scrollY;
    const poses = new Map<string, Pose>();
    for (const element of main.querySelectorAll<HTMLElement>("[data-planet]")) {
      const pose = poseOf(element);
      poses.set(element.dataset.planet!, { ...pose, y: pose.y + window.scrollY - scroll });
    }
    const copy = document.createElement("div");
    copy.className = "pointer-events-none fixed inset-0 z-30 overflow-hidden";
    copy.setAttribute("aria-hidden", "true");
    copy.inert = true;
    const page = main.cloneNode(true) as HTMLElement;
    page.style.cssText = `position:absolute;inset-inline:0;top:${-scroll}px`;
    copy.append(page);
    return { copy, planet: projects[projectIn(before.pathname)]?.id ?? null, poses };
  }

  /** Runs right after the new page is in place, before it is drawn. */
  componentDidUpdate(before: Props, _state: unknown, old: OldPage | null) {
    if (!old) return;
    const play = () => this.play(before.pathname, this.props.pathname, old);
    // After the back button, the browser restores the scroll position a moment
    // later, but still before it draws. Wait for that, then measure.
    if (this.goingBack) {
      startWarp(-1, null); // Hold the 3D planets still for that moment.
      requestAnimationFrame(play);
    } else play();
  }

  private play(oldPath: string, newPath: string, old: OldPage) {
    this.goingBack = false;
    this.scroll = window.scrollY;
    this.removeCopy?.();

    const oldProject = projectIn(oldPath);
    const newProject = projectIn(newPath);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const main = document.getElementById("main")!;

    // The planet that belongs to one page and is also visible on the other.
    const id = projects[newProject]?.id ?? old.planet;
    const target = id && main.querySelector<HTMLElement>(`[data-planet="${id}"]`);
    const to = target ? poseOf(target) : null;
    const from = id ? old.poses.get(id) : undefined;
    const travels = !reduced && to && from && isNear(to) && isNear(from);

    let direction: 1 | -1 = 1;
    if (newProject >= 0 && oldProject >= 0) direction = newProject > oldProject ? 1 : -1;
    else if (newProject < 0) direction = to && !isNear(to) && to.y < 0 ? 1 : -1;
    if (!reduced) startWarp(direction, travels ? id : null);

    this.fadeOut(old.copy, travels ? id : null, reduced ? 1 : 1.12 ** direction);

    // Fade in everything except the planet, which moves instead.
    for (const part of main.querySelectorAll<HTMLElement>(":scope > section > *, :scope > article > *")) {
      if (!reduced && part === target) continue;
      part.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: reduced ? 300 : 500,
        delay: reduced ? 150 : config.textAfter * 1000,
        easing: "ease-out",
        fill: "backwards",
      });
    }
    // With 3D on, the 3D scene moves the planet and the drawing stays hidden.
    const in3D = document.documentElement.hasAttribute("data-planets-3d");
    if (reduced || in3D || !target || !to) return;
    if (travels) movePlanet(target, from, to, direction);
    else if (newProject >= 0) {
      // From one planet to the next: it comes out of the distance.
      const far = { x: 0, y: 0, size: to.size * (direction === 1 ? 0.1 : 2.2) };
      movePlanet(target, far, to, direction, true);
    }
  }

  private fadeOut(copy: HTMLElement, travelling: PlanetId | null, zoom: number) {
    // The copy must not be mistaken for the real page.
    for (const e of copy.querySelectorAll<HTMLElement>("main, main [data-planet], main section")) {
      if (travelling && e.dataset.planet === travelling) e.style.visibility = "hidden";
      e.removeAttribute("id");
      e.removeAttribute("data-planet");
    }
    document.body.append(copy);
    const fade = copy.animate([{ opacity: 1 }, { opacity: 0, transform: `scale(${zoom})` }], {
      duration: zoom === 1 ? 200 : 380,
      easing: "ease-in-out",
      fill: "forwards",
    });
    this.removeCopy = () => copy.remove();
    fade.onfinish = this.removeCopy;
  }

  render() {
    return this.props.children;
  }
}

/** The planet's place, measured from the middle of the screen. */
function poseOf(element: HTMLElement): Pose {
  const box = element.getBoundingClientRect();
  return {
    x: box.left + box.width / 2 - window.innerWidth / 2,
    y: box.top + box.height / 2 - window.innerHeight / 2,
    size: element.offsetWidth,
  };
}

/** On screen, or scrolled just past the edge, which happens a lot on phones. */
const isNear = (p: Pose) => Math.abs(p.y) < window.innerHeight * 1.25;

/** Moves a drawn planet along the same route as the 3D one. */
function movePlanet(element: HTMLElement, from: Pose, to: Pose, direction: 1 | -1, fade = false) {
  const steps = 30;
  const frames = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    // One that appears from the distance only glides. It has no close-up.
    const glide = t * t * (3 - 2 * t);
    const p = fade
      ? { x: to.x * glide, y: to.y * glide, size: from.size + (to.size - from.size) * glide }
      : poseDuringWarp(from, to, t, direction);
    return {
      transform: `translate(${p.x - to.x}px, ${p.y - to.y}px) scale(${p.size / to.size})`,
      ...(fade && { opacity: Math.min(1, t * 2.5) }),
    };
  });
  // Move the drawing, not its box. The 3D planet measures its place from the box.
  element.firstElementChild?.animate(frames, { duration: config.seconds * 1000 });
}
