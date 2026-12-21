/**
 * The letters E and M as stars and the lines between them.
 * x and y run from 0 to 1, with y pointing down. Points are nudged slightly
 * off the grid so the letters look like stars and not like a font.
 */
export const stars: [x: number, y: number][] = [
  // E
  [0.36, 0.05], // 0 top right
  [0.05, 0.02], // 1 top left
  [0.03, 0.5], // 2 middle left
  [0.3, 0.47], // 3 middle right
  [0.06, 0.98], // 4 bottom left
  [0.38, 0.95], // 5 bottom right
  // M
  [0.56, 0.97], // 6 bottom left
  [0.59, 0.04], // 7 top left
  [0.77, 0.56], // 8 middle dip
  [0.94, 0.02], // 9 top right
  [0.98, 0.98], // 10 bottom right
];

export const lines: [from: number, to: number][] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [2, 4],
  [4, 5],
  [6, 7],
  [7, 8],
  [8, 9],
  [9, 10],
];
