import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter } from "three";

/** The 33 letters of the modern Georgian alphabet, in order. */
export const ALPHABET = "აბგდევზთიკლმნოპჟრსტუფქღყშჩცძწჭხჯჰ";

/** The letters are drawn on a 6 by 6 sheet. The spare last cell is a dot. */
export const SHEET = 6;
export const DOT = SHEET * SHEET - 1;

const CELL = 128;

/** Draws every letter once, in the site's own font, on one shared picture. */
export function drawAlphabet() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SHEET * CELL;
  const texture = new CanvasTexture(canvas);
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;

  const font = `600 84px ${getComputedStyle(document.body).fontFamily}`;
  const draw = () => {
    const pen = canvas.getContext("2d");
    if (!pen) return;
    pen.clearRect(0, 0, canvas.width, canvas.height);
    pen.fillStyle = "#fff";
    pen.font = font;
    pen.textAlign = "center";
    pen.textBaseline = "alphabetic";
    [...ALPHABET].forEach((letter, i) => {
      // Center each letter by its real shape, since many hang below the line.
      const m = pen.measureText(letter);
      const x = ((i % SHEET) + 0.5) * CELL;
      const y = (Math.floor(i / SHEET) + 0.5) * CELL;
      pen.fillText(letter, x, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    });
    const dot = (SHEET - 0.5) * CELL;
    pen.beginPath();
    pen.arc(dot, dot, CELL * 0.3, 0, Math.PI * 2);
    pen.fill();
    texture.needsUpdate = true;
  };

  draw();
  // Draw again once the Georgian part of the font has arrived.
  document.fonts.load(font, ALPHABET).then(draw, () => {});
  return texture;
}
