// ===== Kort over verdenerne til kontrolpanelet =====
// Et kort viser verdenen set ovenfra: hver pixel er den øverste blok i en søjle, skygget efter højden,
// så bakker, huse og træer står frem. Vand og hav lader bunden skinne igennem.
// Eksempelkortene viser, hvordan hver verdenstype ser ud, før man opretter den.
import { BLOKKE, topFarve } from "../spil/broekraft/blokke.js";
import { VERDENER } from "../spil/broekraft/verdener.js";
import { HAV } from "../spil/broekraft/verden.js";
import { generer } from "./generator.js";
import { lavPng } from "./png.js";

export const KORTSIDE = 256;                                    // kortene er højst 256 × 256 pixels
const FARVER = BLOKKE.map((b, id) => (b ? topFarve(id) : null));
const USYNLIG = BLOKKE.map(b => !b || !!b.kryds);               // luft og tynde planter ses ikke ovenfra
const VÆSKE = BLOKKE.map(b => !!b?.væske);
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const bland = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// Farve og højde i én søjle: den øverste blok, man kan se, og hvad der skinner op gennem vandet
function søjle(data, i, lag, højde) {
  let y = højde - 1;
  while (y >= 0 && USYNLIG[data[i + y * lag]]) y--;
  if (y < 0) return null;                                       // tom søjle (fx mellem Skyøerne)
  const id = data[i + y * lag];
  if (!VÆSKE[id]) return { farve: FARVER[id], y };
  let bund = y - 1;
  while (bund >= 0 && (USYNLIG[data[i + bund * lag]] || VÆSKE[data[i + bund * lag]])) bund--;
  const under = bund >= 0 ? FARVER[data[i + bund * lag]] : FARVER[id];
  return { farve: bland(under, FARVER[id], Math.min(0.85, 0.45 + (y - bund) * 0.08)), y };
}

// Pixels til kortet: { side, bredde, højde, rgba }. meta: { bredde, dybde, højde, type }
export function kortPixels(data, { bredde, dybde, højde, type }) {
  const opskrift = VERDENER.find(v => v.id === type) || {};
  const hav = opskrift.hav ? hex(opskrift.hav) : null, himmel = hex(opskrift.himmel?.[0] || "#4a9df5");
  const skridt = Math.max(1, Math.ceil(Math.max(bredde, dybde) / KORTSIDE));
  const W = Math.ceil(bredde / skridt), H = Math.ceil(dybde / skridt), lag = bredde * dybde;
  const ys = new Int16Array(W * H), farver = new Array(W * H);
  // Først den øverste blok i hver søjle (ved store verdener springes nogle søjler over)
  for (let pz = 0; pz < H; pz++) for (let px = 0; px < W; px++) {
    const x = Math.min(bredde - 1, px * skridt + (skridt >> 1)), z = Math.min(dybde - 1, pz * skridt + (skridt >> 1));
    const s = søjle(data, x + z * bredde, lag, højde), k = px + pz * W;
    if (!s) { farver[k] = hav || bland(himmel, [255, 255, 255], 0.35); ys[k] = 0; continue; }
    let farve = s.farve;
    // Havet rundt om øen er ikke blokke, men en flade i højde HAV: bunden under den bliver blå (eller lava).
    // I en verden helt under vandet får alt et blåt skær.
    if (hav && opskrift.undervand) farve = bland(farve, hav, 0.3);
    else if (hav && s.y + 1 < HAV) farve = bland(farve, hav, Math.min(0.85, 0.5 + (HAV - s.y - 1) * 0.08));
    farver[k] = farve; ys[k] = s.y;
  }
  // Så skygge: lyst hvor landet stiger mod nordvest, mørkt hvor det falder, og lidt lysere jo højere oppe
  const rgba = new Uint8ClampedArray(W * H * 4);                // lys sne i højden må ikke løbe over 255
  for (let pz = 0; pz < H; pz++) for (let px = 0; px < W; px++) {
    const k = px + pz * W, nabo = ys[Math.max(0, px - 1) + Math.max(0, pz - 1) * W];
    const hæld = Math.max(-0.3, Math.min(0.25, (ys[k] - nabo) / skridt * 0.12));
    const f = (1 + hæld) * (0.86 + 0.28 * Math.min(1, ys[k] / 32));
    const farve = farver[k];
    rgba[k * 4] = farve[0] * f; rgba[k * 4 + 1] = farve[1] * f; rgba[k * 4 + 2] = farve[2] * f; rgba[k * 4 + 3] = 255;
  }
  return { bredde: W, højde: H, rgba };
}

// Kortet som PNG-billede
export function tegnKort(data, meta) {
  const { bredde, højde, rgba } = kortPixels(data, meta);
  return lavPng(bredde, højde, rgba);
}

// Eksempelkortene laves med samme lille størrelse og frø, så de ligner hinanden fra gang til gang
export const EKSEMPEL = { bredde: 128, dybde: 128, højde: 64, frø: 2026 };

// Lav en lille eksempelverden med samme generator som rigtige verdener, og tegn dens kort.
// En verden på 128 × 128 tager kun få millisekunder, så det sker direkte og ikke i en worker.
const lavEksempel = type => { const meta = { ...EKSEMPEL, type }; return tegnKort(generer(meta), meta); };

// Eksempelkort af hver verdenstype: de laves ét ad gangen og huskes, til programmet lukkes
export class Eksempelkort {
  constructor({ lav = lavEksempel } = {}) {
    this.lav = lav; this.kort = new Map(); this.kø = Promise.resolve();
  }
  hent(type) {
    if (!VERDENER.some(v => v.id === type && !v.skjult)) return Promise.reject(new Error("Ukendt verdenstype"));
    if (!this.kort.has(type)) {
      const løfte = this.kø = this.kø.catch(() => {}).then(() => this.lav(type));
      løfte.catch(() => this.kort.delete(type));                // gik det galt, prøves der igen næste gang
      this.kort.set(type, løfte);
    }
    return this.kort.get(type);
  }
}
