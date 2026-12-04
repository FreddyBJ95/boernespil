// ===== Programikonet til Windows =====
// Tegner en Brøkraft-græsblok med spillets egne pixel-mønstre (samme skrå terning som i hotbaren)
// og gemmer den som broekraft.ico. Køres kun, når ikonet skal ændres; byg.js bruger den gemte fil.
//   deno run --allow-read --allow-write windows/lav-ikon.js      (fra server/)
import { writeFileSync } from "node:fs";
import { mønsterPixels } from "../../spil/broekraft/blokke.js";
import { lavPng } from "../png.js";

const T = 16;
const TOP = mønsterPixels("græsTop"), SIDE = mønsterPixels("græsSide");
// De tre synlige flader i en terning på 64 × 64: [mønster, a, b, c, d, e, f, skygge] som i spillets ikon(id)
const FLADER = [
  [TOP, 26, 13, -26, 13, 32, 6, 0],
  [SIDE, 26, 13, 0, 29, 6, 19, 0.2],
  [SIDE, 26, -13, 0, 29, 32, 32, 0.38],
];

// Farven i et punkt (x, y) på en 64 × 64 tegning, eller null uden for terningen
function punkt(x, y) {
  let farve = null;
  for (const [px, a, b, c, d, e, f, skygge] of FLADER) {
    const det = a * d - b * c, dx = x - e, dy = y - f;
    const u = (d * dx - c * dy) / det, v = (a * dy - b * dx) / det;   // hvor på fladen punktet ligger (0–1)
    if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;
    const k = (Math.floor(v * T) * T + Math.floor(u * T)) * 4;
    if (px[k + 3] < 128) continue;
    farve = [px[k] * (1 - skygge), px[k + 1] * (1 - skygge), px[k + 2] * (1 - skygge)];
  }
  return farve;
}

// Ikonet i én størrelse: 4 × 4 prøver pr. pixel giver bløde kanter og skarpe pixels på fladerne
function tegn(side) {
  const rgba = new Uint8Array(side * side * 4), N = 4;
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    let r = 0, g = 0, b = 0, n = 0;
    for (let sy = 0; sy < N; sy++) for (let sx = 0; sx < N; sx++) {
      const p = punkt((x + (sx + 0.5) / N) * 64 / side, (y + (sy + 0.5) / N) * 64 / side);
      if (p) { r += p[0]; g += p[1]; b += p[2]; n++; }
    }
    const k = (y * side + x) * 4;
    if (n) { rgba[k] = r / n; rgba[k + 1] = g / n; rgba[k + 2] = b / n; rgba[k + 3] = 255 * n / (N * N); }
  }
  return rgba;
}

// Små størrelser som klassisk bitmap (BGRA nedefra og op + tom maske), 256 som PNG — det læser alle Windows-udgaver
function bitmap(side, rgba) {
  const maske = Math.ceil(side / 32) * 4 * side, ud = new Uint8Array(40 + side * side * 4 + maske), v = new DataView(ud.buffer);
  v.setUint32(0, 40, true); v.setInt32(4, side, true); v.setInt32(8, side * 2, true);
  v.setUint16(12, 1, true); v.setUint16(14, 32, true); v.setUint32(20, side * side * 4 + maske, true);
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    const k = (y * side + x) * 4, i = 40 + ((side - 1 - y) * side + x) * 4;
    ud[i] = rgba[k + 2]; ud[i + 1] = rgba[k + 1]; ud[i + 2] = rgba[k]; ud[i + 3] = rgba[k + 3];
  }
  return ud;
}

// .ico: en lille indholdsfortegnelse efterfulgt af billederne
export function lavIco(sider = [16, 24, 32, 48, 64, 256]) {
  const billeder = sider.map(side => (side >= 256 ? lavPng(side, side, tegn(side)) : bitmap(side, tegn(side))));
  const hoved = 6 + 16 * sider.length, ud = new Uint8Array(hoved + billeder.reduce((n, b) => n + b.length, 0)), v = new DataView(ud.buffer);
  v.setUint16(2, 1, true); v.setUint16(4, sider.length, true);
  let plads = hoved;
  sider.forEach((side, i) => {
    const o = 6 + 16 * i;
    ud[o] = side >= 256 ? 0 : side; ud[o + 1] = side >= 256 ? 0 : side;
    v.setUint16(o + 4, 1, true); v.setUint16(o + 6, 32, true);
    v.setUint32(o + 8, billeder[i].length, true); v.setUint32(o + 12, plads, true);
    ud.set(billeder[i], plads); plads += billeder[i].length;
  });
  return ud;
}

export const ikonPng = side => lavPng(side, side, tegn(side));   // til at se ikonet uden Windows

if (import.meta.main) writeFileSync(new URL("./broekraft.ico", import.meta.url), lavIco());
