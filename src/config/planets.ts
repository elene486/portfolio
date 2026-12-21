/**
 * Every planet's look and place in space. Change values here and both the
 * drawn planets (now) and the 3D planets (later steps) follow.
 *
 * position: [x, y, z]. The camera flies toward negative z, so a smaller z is
 * further along the journey. Positive x is to the right.
 */
export type PlanetKind = "letters" | "embers" | "electrons" | "satellites";

export type Planet = {
  kind: PlanetKind;
  position: [x: number, y: number, z: number];
  radius: number;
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
    position: [5, 0, -40],
    radius: 3.4,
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
    position: [-5, 0.5, -80],
    radius: 2.8,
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
    position: [5, -0.5, -120],
    radius: 3,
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
    position: [-5, 0, -160],
    radius: 3.2,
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
