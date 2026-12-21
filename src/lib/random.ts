/**
 * A tiny random number generator with a fixed seed. The same seed always
 * gives the same numbers, so the sky looks the same on every visit.
 */
export function seededRandom(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}
