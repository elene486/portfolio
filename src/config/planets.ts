/**
 * Every planet's look, size and place. Change values here and both the drawn
 * planets and the 3D planets follow.
 */
export type PlanetKind = "letters" | "embers" | "electrons" | "satellites";

export type Planet = {
  kind: PlanetKind;
  /** How far along the flight it is. Smaller numbers are further away. */
  z: number;
  /** 1 fills the space the page leaves for it. 1.2 is 20% bigger. */
  size: number;
  /** Nudges it sideways and up, measured in planet widths. */
  offset: [x: number, y: number];
  /** Which side of the screen the planet sits on; the text takes the other. */
  side: "left" | "right";
  colors: {
    light: string; // side facing the sun
    base: string;
    dark: string; // side in shadow
    accent: string; // rings, electrons, satellites
    glow: string;
  };
};

export const planets = {
  "georgian-shades": {
    kind: "letters",
    z: -40,
    size: 1,
    offset: [0, 0],
    side: "right",
    colors: {
      light: "#ffc2a1",
      base: "#ff8264",
      dark: "#8f2f3a",
      accent: "#f6c667",
      glow: "#ff8a6b",
    },
  },
  cooked: {
    kind: "embers",
    z: -80,
    size: 1,
    offset: [0, 0],
    side: "left",
    colors: {
      light: "#8a4a2c",
      base: "#53271f",
      dark: "#1f0f18",
      accent: "#ffc55c",
      glow: "#f0a03c",
    },
  },
  "periodic-table": {
    kind: "electrons",
    z: -120,
    size: 1,
    offset: [0, 0],
    side: "right",
    colors: {
      light: "#eafffb",
      base: "#7fd8ce",
      dark: "#1d4f63",
      accent: "#f6c667",
      glow: "#6fd6c8",
    },
  },
  servicelog: {
    kind: "satellites",
    z: -160,
    size: 1,
    offset: [0, 0],
    side: "left",
    colors: {
      light: "#5fb3b3",
      base: "#256a7c",
      dark: "#0d2742",
      accent: "#f6c667",
      glow: "#3f9aa6",
    },
  },
} satisfies Record<string, Planet>;

export type PlanetId = keyof typeof planets;

/** Planets that have a 3D version so far. The others stay as drawings. */
export const planetsIn3D: PlanetId[] = ["georgian-shades"];
