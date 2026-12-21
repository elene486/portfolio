import type { PlanetId } from "@/config/planets";

/** Where the page has left room for a planet, in pixels. */
export type Spot = {
  /** Center of the space, measured from the top left when at rest. */
  x: number;
  y: number;
  width: number;
  /** The scroll position at which the planet is at rest. */
  restingScroll: number;
};

/**
 * Where we are in the flight. Scrolling writes to this and the 3D scene reads
 * it on every frame. It is a plain object and not React state, because it
 * changes up to 120 times a second and nothing needs to re-render.
 */
export const journey = {
  /** 0 is the first stop, 1 the second, and 1.5 is halfway between them. */
  target: 0,
  /** When the current page opened. */
  openedAt: 0,
  /** The planet the mouse is on. */
  hovered: null as PlanetId | null,
  /** The space the current page has left for each planet, and for the constellation. */
  spots: {} as Partial<Record<PlanetId | "constellation", Spot>>,
};

/** Reads the page layout. Runs after every page change and resize. */
export function measureSpots() {
  journey.spots = {};
  for (const element of document.querySelectorAll<HTMLElement>("[data-planet], [data-constellation]")) {
    const box = element.getBoundingClientRect();
    const restingScroll = element.closest<HTMLElement>("section[id]")?.offsetTop ?? 0;
    journey.spots[(element.dataset.planet as PlanetId) ?? "constellation"] = {
      x: box.left + box.width / 2,
      y: box.top + box.height / 2 + window.scrollY - restingScroll,
      width: element.offsetWidth,
      restingScroll,
    };
  }
}
