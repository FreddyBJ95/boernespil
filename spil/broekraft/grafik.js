// ===== Ny grafik til Broekraft (mockup) =====
// Samme blokke og verdener som før, men med:
//  · sollys og skygger: siderne mod solen er varme, skyggesiderne kølige, og træer kaster skygge på græsset
//  · en blød himmel med sol og glød, som tågen i horisonten passer til
//  · levende vand: lyst og turkis på lavt vand, mørkt på dybt, med skum ved kysten og glimt af solen
//  · planter og blade, der svajer i vinden, og skygger fra skyer, der driver hen over landet
//  · skarpe teksturer tæt på, der ikke flimrer langt væk
//  · rigtigt lys fra lamper, fakler og bål, der breder sig blok for blok (som i Minecraft) — og mørke huler,
//    hvor dagslyset ikke når ind, så man selv må sætte lys op
// Alt lyset regnes ud én gang, når en klump bygges, og gemmes i blokkenes hjørner — så det koster
// ikke noget at tegne. Samtidig fylder 3D-modellen under halvdelen af før: hjørnerne gemmes som små
// heltal, og kopien i JavaScript slippes, så snart grafikkortet har fået sin.

import * as THREE from "./three.js";
import { BLOKKE, ID } from "./blokke.js";
import { Verden, HAV, rng, lavStøj } from "./verden.js";

const CS = 16;                                     // blokke pr. klump
const T = 16;                                      // pixels pr. tekstur
const DMAX = 1.25;                                 // det klareste lys, et hjørne kan gemme (1 = fuldt lys)
// Solens retning (fast — skyggerne regnes ud fra den). Solen står højt i sydøst.
export const SOL = new THREE.Vector3(0.5, 0.75, -0.45).normalize();
const [SX, SY, SZ] = SOL.toArray();

// De seks sider: retning, hjørner (samme rækkefølge som verden.js), tekstur-side og hvor meget himmel de ser
// (skygge: fast lysstyrke pr. side, som i verden.js — bruges til lyset fra lyskilder og i mørke huler)
const FLADER = [
  { n: [0, 1, 0], v: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], side: "top", himmel: 1, jord: 0, skygge: 1 },
  { n: [0, -1, 0], v: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], side: "bund", himmel: 0.4, jord: 1, skygge: 0.55 },
  { n: [1, 0, 0], v: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], side: "side", himmel: 0.85, jord: 0.4, skygge: 0.8 },
  { n: [-1, 0, 0], v: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], side: "side", himmel: 0.85, jord: 0.4, skygge: 0.8 },
  { n: [0, 0, 1], v: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], side: "side", himmel: 0.85, jord: 0.4, skygge: 0.9 },
  { n: [0, 0, -1], v: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], side: "side", himmel: 0.85, jord: 0.4, skygge: 0.7 },
];
for (const F of FLADER) {
  F.t = [0, 1, 2].filter(a => F.n[a] === 0);      // de to akser langs fladen (bruges af ao())
  F.akse = [0, 1, 2].find(a => F.n[a] !== 0);
  F.sol = F.n[0] * SX + F.n[1] * SY + F.n[2] * SZ;
}
const AO_NY = [0.52, 0.7, 0.86, 1];               // mørkere i hjørner og kroge
const KRYDS = [
  [[0.15, 0, 0.15], [0.85, 0, 0.85], [0.85, 1, 0.85], [0.15, 1, 0.15]],
  [[0.85, 0, 0.15], [0.15, 0, 0.85], [0.15, 1, 0.85], [0.85, 1, 0.15]],
];
// Lyset regnes i skærmens lysstyrke (som lin() i verden.js) — shaderen gør det lineært igen
const kod = d => Math.round(Math.min(1, Math.max(0, d / DMAX)) * 255);
const linTilSkærm = l => Math.pow(l, 1 / 2.2);
const KOD1 = kod(1);
const hash = (x, y, z) => {
  let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1442695041)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
};

// Hvilke blokke får hvad
const BLAD = BLOKKE.map(b => !!b && /blade$/i.test(b.navn));                      // svajer lidt
const GRØN = new Set(["Græs", "Blade", "Jungleblade", "Palmeblade", "Højt græs", "Bregne"].map(n => ID[n]).filter(Boolean));
const NATUR = BLOKKE.map(b => !!b && ["græs", "sand", "sten"].includes(b.lyd));  // små forskelle fra blok til blok
const ATLAS_LAG = new Set(["fast", "blad", "plante", "lys"]);
const GAMLE_LAG = new Set(["lava", "ild", "portal"]);                              // bygges som før og pakkes bagefter
export const NYE_LAG = ["fast", "blad", "plante", "lys", "vand", "lava", "ild", "portal"];
const lagNøgle = (nøgle, lag) => (lag === "fast" ? nøgle : `${nøgle}|${lag}`);
const klumpNøgle = (x, y, z) => `${x >> 4},${y >> 4},${z >> 4}`;
const nytLag = () => ({ pos: [], uv: [], farve: [], idx: [] });
function frigiv() { this.array = null; }           // grafikkortet har sin egen kopi nu

// ---------- Lys fra lamper, fakler og bål (som i Minecraft) ----------
// Hver lyskilde har et lysniveau fra 1 til 15. Lyset breder sig fra blok til blok gennem luft, glas og vand og
// bliver ét trin svagere for hver blok — rundt om hjørner, men ikke gennem vægge. Dagslyset gør det samme ind
// under tage og ned i huler: celler, der kan se himlen lige op, har fuldt dagslys, og for hver blok længere inde
// bliver det mørkere. Så er en hule mørk, indtil man selv sætter lys op. Lyset regnes ud, når en klump bygges,
// og gemmes i hjørnerne sammen med resten — der er ingen lys-kort, der fylder i hukommelsen.
const LMAX = 15;                                   // det stærkeste lys (en lampe eller et bål)
const HMAX = 8;                                    // dagslyset når 8 blokke ind under et tag eller ned i en hule
const NIVEAU = {
  Lampe: 15, Glødesten: 15, Havlygte: 15, Lygtemand: 15, Lanterne: 15, Ildsted: 15, Fakkel: 14, Stearinlys: 9,
  Ild: 13, Portal: 11, Lyskæde: 12, Stjerneblok: 12, Regnbuelys: 13, Krystal: 10, Hjerteblok: 10, Glimmerguld: 9,
  Guldkiste: 9, Atomslim: 8, Kontrolpult: 8, Ur: 7, Glødesvamp: 7, Magma: 6,
};
export const LYS = Uint8Array.from(BLOKKE, b => (!b ? 0 : b.væske === "lava" ? 13 : NIVEAU[b.navn] ?? (b.lyser ? 12 : 0)));
const FORM = BLOKKE.map(b => b?.form || null);     // lyskilder med deres egen lille 3D-model (se blokke.js)
const GULV = 0.3, HULE = [0.85, 0.86, 0.92];         // et svagt, køligt skær i helt mørke huler, så man lige kan ane formerne
const dagslys = h => (h / HMAX) * (h / HMAX);     // dagslys-trin → lysstyrke (falder hurtigt ind i en hule)
const NB = [1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1];   // de seks naboer
const HR = 32, BR = 16 + 2 * LMAX;                 // størrelsen af områderne omkring en klump, hvor lyset regnes

// ---------- Lyset i hver verden (ud fra verdenens farver i verdener.js) ----------
// Solen er lidt varm, himlen lidt blå — så siderne mod solen bliver varme og skyggerne kølige.
export function lysOpsætning(cfg) {
  const s = h => hex(h).map(v => v / 255), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const sol = cfg.sol ? mix([1, 1, 1], s(cfg.sol), 0.55) : s("#ffb488");
  const himmel = mix(mix(s(cfg.himmel[0]), s(cfg.himmel[1]), 0.5), [1, 1, 1], 0.5);
  const jord = s(cfg.lys[1]);
  const kS = 0.7 * cfg.lys[3] / 1.4, kH = 0.64 * cfg.lys[2] / 2.2;
  const lum = c => c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15;
  const o = { sol: sol.map(v => v * kS), himmel: himmel.map(v => v * kH), jord: jord.map(v => v * 0.3) };
  // Blokkene skal være omtrent lige lyse i alle verdener (som i dag) — kun farven og skyggernes styrke skifter
  const top = lum(o.sol) * SY + lum(o.himmel), k = Math.min(1.05, 0.78 + 0.22 * top) / top;
  for (const n of ["sol", "himmel", "jord"]) o[n] = o[n].map(v => v * k);
  o.solLum = lum(o.sol); o.himmelLum = lum(o.himmel); o.jordLum = lum(o.jord);
  return o;
}

// ---------- Nye teksturer til de mest brugte blokke (16×16 pixels, samme stil, blødere farver) ----------
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const pal = (...f) => f.map(hex);
const fra = (p, v) => p[Math.max(0, Math.min(p.length - 1, Math.floor(v * p.length)))];
const om = (a, b) => { const d = Math.abs(a - b); return Math.min(d, T - d); };   // afstand hele vejen rundt
// Blød støj, der går i ét hen over kanten af fliserne
function glatStøj(r, celle) {
  const n = T / celle, g = Array.from({ length: n * n }, () => r());
  const v = (i, j) => g[((j + n) % n) * n + ((i + n) % n)];
  return (x, y) => {
    const fx = x / celle, fy = y / celle, i = Math.floor(fx), j = Math.floor(fy), tx = fx - i, ty = fy - j;
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const a = v(i, j) + (v(i + 1, j) - v(i, j)) * sx, b = v(i, j + 1) + (v(i + 1, j + 1) - v(i, j + 1)) * sx;
    return a + (b - a) * sy;
  };
}
const alle = fn => { for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) fn(x, y); };

const NYE_MØNSTRE = {
  græsTop(set, r) {
    const p = pal("#4c9a35", "#58aa3c", "#64b944", "#71c64c", "#80d257"), s = glatStøj(r, 4), s2 = glatStøj(r, 8);
    alle((x, y) => set(x, y, fra(p, s(x, y) * 0.55 + s2(x, y) * 0.25 + r() * 0.2)));
    for (let i = 0; i < 12; i++) {                                          // små græsstrå med skygge under
      const x = Math.floor(r() * T), y = Math.floor(r() * T);
      set(x, y, hex("#97e068")); set(x, (y + 1) % T, hex("#448e30"));
    }
  },
  jord(set, r) {
    const p = pal("#7a4c29", "#87562f", "#936135", "#9f6c3d"), s = glatStøj(r, 4);
    alle((x, y) => set(x, y, fra(p, s(x, y) * 0.65 + r() * 0.35)));
    for (let i = 0; i < 6; i++) {                                           // små runde sten
      const x = Math.floor(r() * T), y = Math.floor(r() * T);
      set(x, y, hex("#b88a5c")); set((x + 1) % T, y, hex("#a77a4e")); set(x, (y + 1) % T, hex("#63401f")); set((x + 1) % T, (y + 1) % T, hex("#6e4623"));
    }
  },
  græsSide(set, r) {
    NYE_MØNSTRE.jord(set, r);
    const p = pal("#4c9a35", "#58aa3c", "#64b944", "#71c64c");
    for (let x = 0; x < T; x++) {
      const h = 3 + (r() < 0.5 ? 1 : 0) + (r() < 0.2 ? 2 : 0);              // græsset hænger lidt ned over kanten
      for (let y = 0; y < h; y++) set(x, y, y === 0 ? hex("#84d55a") : fra(p, 0.25 + r() * 0.75 - y * 0.08));
      set(x, h, hex("#5a391b"));                                            // skygge under græsset
    }
  },
  sten(set, r) {
    const p = pal("#848b94", "#8e959e", "#979ea7"), s = glatStøj(r, 4);
    alle((x, y) => set(x, y, fra(p, s(x, y) * 0.6 + r() * 0.4)));
    const sten = [[3, 3, 3.2, 2.4], [11, 2, 3, 2.2], [7, 9, 3.6, 2.8], [14, 11, 2.6, 2.6], [2, 13, 2.8, 2]];
    alle((x, y) => {
      for (const [cx, cy, rx, ry] of sten) {
        const dx = ((x - cx + 24) % T) - 8, dy = ((y - cy + 24) % T) - 8, d = (dx / rx) ** 2 + (dy / ry) ** 2;
        if (d >= 1) continue;
        set(x, y, d > 0.5 ? (dx + dy < 0 ? hex("#b5bbc3") : hex("#6c737c")) : fra(pal("#9da4ad", "#a6adb5"), r()));
      }
    });
  },
  sand(set, r) {
    const p = pal("#e4cc8a", "#ebd597", "#f1dea5"), s = glatStøj(r, 4);
    alle((x, y) => set(x, y, fra(p, s(x, y) * 0.6 + r() * 0.4)));
    for (let k = 0; k < 4; k++) for (let x = 0; x < T; x++) {               // bløde riller fra vinden
      const y = (k * 4 + 1 + Math.round(Math.sin(x * 0.7 + k * 2) * 1.2) + T) % T;
      set(x, y, hex("#d9bf7c"));
    }
    for (let i = 0; i < 5; i++) set(Math.floor(r() * T), Math.floor(r() * T), hex("#fff4d2"));
  },
  stamme(set, r) {
    alle((x, y) => {
      const rille = x % 4 === 0 || (x % 4 === 1 && (y + x * 3) % 7 === 0);
      set(x, y, rille ? hex("#553620") : x % 4 === 2 ? fra(pal("#8b6040", "#956a46"), r()) : fra(pal("#6f4a2c", "#7a5232"), r()));
    });
  },
  stammeTop(set, r) {
    alle((x, y) => {
      const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
      set(x, y, d > 6.5 ? hex("#6b4a2b") : Math.floor(d) % 2 ? fra(pal("#c99a62", "#d1a46b"), r()) : fra(pal("#a97f4c", "#b38953"), r()));
    });
  },
  blade(set, r) {
    const s = glatStøj(r, 4);
    alle((x, y) => set(x, y, fra(pal("#2a6f29", "#2f7a2d", "#358531"), s(x, y) * 0.7 + r() * 0.3)));
    for (let i = 0; i < 18; i++) {                                          // små runde blade med lys overside
      const cx = Math.floor(r() * T), cy = Math.floor(r() * T);
      alle((x, y) => {
        const dx = om(x, cx), dy = ((y - cy + 24) % T) - 8, d = dx * dx + dy * dy;
        if (d <= 2) set(x, y, dy < 0 ? hex("#6fc556") : d === 0 ? hex("#58b046") : hex("#469c3b"));
      });
    }
    for (let i = 0; i < 4; i++) set(Math.floor(r() * T), Math.floor(r() * T), hex("#1c4f1d"));
  },
  planker(set, r) {
    const træ = pal("#c48f55", "#bb8650", "#c99a5e", "#b88049");
    alle((x, y) => {
      const bræt = Math.floor(y / 4), ry = y % 4, søm = x === (bræt % 2 ? 4 : 12);
      let c = ry === 0 ? hex("#d9ab70") : ry === 3 ? hex("#8a5e30") : træ[bræt];
      if (søm) c = hex("#7a5228");
      else if (ry === 1 && (x * 7 + bræt * 3) % 9 === 0) c = hex("#a87444");          // årer i træet
      set(x, y, c);
    });
    for (const [x, y] of [[5, 1], [11, 5], [3, 9], [13, 13]]) set(x, y, hex("#5e4128"));   // søm
  },
};
function nyBlomst(farve) {
  return (set, r) => {
    alle((x, y) => set(x, y, [0, 0, 0], 0));
    for (let y = 8; y < T; y++) { set(7, y, hex("#3f9b35")); set(8, y, hex("#2d7a26")); }
    for (const [x, y] of [[5, 12], [6, 12], [6, 11], [9, 10], [10, 10], [10, 11]]) set(x, y, hex("#58b84a"));
    const c = hex(farve), lys = c.map(v => Math.min(255, v + 50)), mørk = c.map(v => v * 0.75 | 0);
    for (const [ox, oy] of [[0, -2.6], [2.5, -0.8], [1.6, 2.1], [-1.6, 2.1], [-2.5, -0.8]]) {
      alle((x, y) => { const d = (x - 7.5 - ox) ** 2 + (y - 5 - oy) ** 2; if (d < 3) set(x, y, d < 0.8 ? lys : oy > 1 ? mørk : c); });
    }
    alle((x, y) => { const d = (x - 7.5) ** 2 + (y - 5) ** 2; if (d < 2) set(x, y, d < 0.6 ? hex("#fff6b0") : hex("#ffc93a")); });
  };
}
// [blok, side, maler] — siden peger på det felt i atlasset, der males om (andre blokke med samme felt følger med)
const OMMALING = [
  ["Græs", "top", NYE_MØNSTRE.græsTop], ["Græs", "side", NYE_MØNSTRE.græsSide], ["Jord", "side", NYE_MØNSTRE.jord],
  ["Sten", "side", NYE_MØNSTRE.sten], ["Sand", "side", NYE_MØNSTRE.sand], ["Træstamme", "side", NYE_MØNSTRE.stamme],
  ["Træstamme", "top", NYE_MØNSTRE.stammeTop], ["Blade", "side", NYE_MØNSTRE.blade], ["Planker", "side", NYE_MØNSTRE.planker],
  ["Rød blomst", "side", nyBlomst("#ef3b4f")], ["Gul blomst", "side", nyBlomst("#ffd21f")],
];

// ---------- Nyt atlas: samme felter, men med kant om hvert felt, så det kan blive skarpt tæt på og glat langt væk ----------
export function lavNytAtlas(atlas) {
  const kilde = atlas.tekstur.image, W = kilde.width, H = kilde.height, KOL = W / T, RÆK = H / T;
  const px = kilde.getContext("2d").getImageData(0, 0, W, H).data;          // en kopi — det gamle atlas røres ikke
  const felt = (id, side) => { const [u0, , , v1] = atlas.uv(id, side); return [Math.round((u0 - 0.0005) * W / T), Math.round((1 - v1 - 0.0005) * H / T)]; };
  for (const [navn, side, maler] of OMMALING) {
    if (ID[navn] === undefined) continue;
    const [i, j] = felt(ID[navn], side);
    maler((x, y, c, a = 255) => { const k = ((j * T + y) * W + i * T + x) * 4; px[k] = c[0]; px[k + 1] = c[1]; px[k + 2] = c[2]; px[k + 3] = a; }, rng(navn.length * 977 + side.length));
  }
  // Gennemsigtige pixels får farven fra naboerne, så blomsterne ikke får mørke kanter langt væk
  for (let gang = 0; gang < 2; gang++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = (y * W + x) * 4;
    if (px[k + 3] > 127) continue;
    let r = 0, g = 0, b = 0, n = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (Math.floor(nx / T) !== Math.floor(x / T) || Math.floor(ny / T) !== Math.floor(y / T) || nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const q = (ny * W + nx) * 4;
      if (px[q + 3] > 127 || (gang && (px[q] || px[q + 1] || px[q + 2]))) { r += px[q]; g += px[q + 1]; b += px[q + 2]; n++; }
    }
    if (n) { px[k] = r / n; px[k + 1] = g / n; px[k + 2] = b / n; }
  }
  // Hvert felt får 4 pixels kant (gentagelse af yderste række), så de små udgaver ikke blander naboerne ind
  const P = 4, C = T + 2 * P, W2 = KOL * C, H2 = RÆK * C, ud = new Uint8Array(W2 * H2 * 4);
  for (let j = 0; j < RÆK; j++) for (let i = 0; i < KOL; i++) for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) {
    const sx = i * T + Math.min(T - 1, Math.max(0, x - P)), sy = j * T + Math.min(T - 1, Math.max(0, y - P));
    const s = (sy * W + sx) * 4, d = ((j * C + y) * W2 + i * C + x) * 4;
    ud[d] = px[s]; ud[d + 1] = px[s + 1]; ud[d + 2] = px[s + 2]; ud[d + 3] = px[s + 3];
  }
  const tekstur = new THREE.DataTexture(ud, W2, H2);
  tekstur.colorSpace = THREE.SRGBColorSpace;
  tekstur.magFilter = THREE.NearestFilter;
  tekstur.minFilter = THREE.NearestMipmapLinearFilter;                       // skarp tæt på, rolig langt væk
  tekstur.generateMipmaps = true;
  tekstur.needsUpdate = true;
  const N = 65535;                                                           // UV gemmes som 16-bit heltal
  const uvTab = BLOKKE.map((b, id) => b && Object.fromEntries(["top", "side", "bund"].map(s => {
    const [i, j] = felt(id, s);
    return [s, [(i * C + P) / W2, (j * C + P + T) / H2, (i * C + P + T) / W2, (j * C + P) / H2].map(v => Math.round(v * N))];
  })));
  return { tekstur, uv: (id, side) => uvTab[id][side], str: [W2, H2], bytes: Math.round(W2 * H2 * 4 * 4 / 3) };
}

// Blød støj (64×64), der gentager sig — til skyggerne fra skyerne
export function lavSkyStøj() {
  const S = 64, G = 8, R = rng(4242), g = Array.from({ length: G * G }, () => R()), data = new Uint8Array(S * S * 4);
  const v = (i, j) => g[((j + G) % G) * G + ((i + G) % G)];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const fx = x / (S / G), fy = y / (S / G), i = Math.floor(fx), j = Math.floor(fy), tx = fx - i, ty = fy - j;
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const a = v(i, j) + (v(i + 1, j) - v(i, j)) * sx, b = v(i, j + 1) + (v(i + 1, j + 1) - v(i, j + 1)) * sx;
    data[(y * S + x) * 4] = Math.round((a + (b - a) * sy) * 255); data[(y * S + x) * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(data, S, S);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

// ---------- Shadere (små og enkle, så de kører fint på en iPad) ----------
const HIMMEL_GLSL = /* glsl */`
uniform vec3 uHimmelTop, uHorisont, uGloed, uSol;
uniform float uSolSynlig;
vec3 himmelFarve(vec3 d) {
  float h = clamp(d.y, 0.0, 1.0);
  vec3 c = mix(uHorisont, uHimmelTop, pow(h, 0.5));
  float s = max(dot(d, uSol), 0.0);
  return c + uGloed * (pow(s, 5.0) * 0.28 + pow(s, 40.0) * 0.45) * uSolSynlig;
}
uniform float uTaageNaer, uTaageFjern;
vec3 taage(vec3 c, vec3 verden) {
  vec3 v = verden - cameraPosition;
  float f = smoothstep(uTaageNaer, uTaageFjern, length(v));
  return mix(c, himmelFarve(normalize(vec3(v.x, max(v.y, 0.0) * 0.35, v.z))), f);
}`;

const BLOK_V = /* glsl */`
attribute vec4 farve;
uniform float uTid;
uniform vec2 uUvSkala, uUvFlyt;
varying vec2 vUv;
varying vec3 vLys, vVerden;
varying float vSol, vBlok;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  // alfa gemmer to tal: solens andel (eller hvor meget planten svajer) og lyset fra lyskilder (0–15 hver)
  float a = floor(farve.a * 255.0 + 0.5), hoej = floor(a / 16.0);
  vBlok = (a - hoej * 16.0) / 15.0;
  #ifdef SVAJ
    float t = uTid * 1.7 + w.x * 0.37 + w.z * 0.29;
    w.xz += vec2(sin(t), cos(t * 0.83)) * 0.075 * (hoej / 15.0);
    vSol = 0.5;
  #else
    vSol = hoej / 15.0;
  #endif
  vUv = uv * uUvSkala + uUvFlyt;
  vLys = pow(farve.rgb * ${DMAX.toFixed(2)}, vec3(2.2));
  vVerden = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const BLOK_F = /* glsl */`
uniform sampler2D map, uSkyStoej;
uniform vec2 uAtlasStr;
uniform vec3 uSolLys, uHimmelLys, uBlokLys;
uniform float uTid, uOpacitet;
varying vec2 vUv;
varying vec3 vLys, vVerden;
varying float vSol, vBlok;
${HIMMEL_GLSL}
void main() {
  #ifdef ATLAS
    vec2 tx = vUv * uAtlasStr, a = dFdx(tx), b = dFdy(tx);
    float lod = clamp(0.5 * log2(max(dot(a, a), dot(b, b))), 0.0, 2.0);
    vec4 t = textureLod(map, vUv, lod);
  #else
    vec4 t = texture2D(map, vUv);
  #endif
  if (t.a < ALFA) discard;
  vec3 lys = vLys;
  #ifndef GLOED
    #ifdef SKYSKYGGE
      float s = texture2D(uSkyStoej, vVerden.xz * 0.011 + vec2(uTid * 0.004, uTid * 0.0015)).r;
      lys *= 1.0 - vSol * smoothstep(0.56, 0.76, s) * 0.4;
    #endif
    lys *= mix(uHimmelLys, uSolLys, vSol);
    // lyset fra fakler, lamper og bål: varmt, blafrer en anelse og betyder mest, hvor dagslyset er svagt
    float blaf = 0.95 + 0.05 * sin(uTid * 7.0 + vVerden.x * 0.8 + vVerden.z * 0.6) * sin(uTid * 4.3 + vVerden.y * 0.9);
    // (lysniveauet bliver til lysstyrke som i Minecraft: tæt på lyskilden er det klart, og så falder det hurtigt)
    float bl = pow(vBlok / (4.0 - 3.0 * vBlok), 1.6);
    lys += uBlokLys * bl * blaf * clamp(1.0 - dot(lys, vec3(0.3, 0.55, 0.15)), 0.2, 1.0);
  #endif
  gl_FragColor = vec4(taage(t.rgb * lys, vVerden), uOpacitet);
  #include <colorspace_fragment>
}`;

const VAND_V = /* glsl */`
attribute vec4 farve;
uniform float uTid;
varying vec2 vUv;
varying vec4 vData;
varying vec3 vVerden;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  w.y += ((sin(w.x * 1.4 + uTid * 1.8) + sin(w.z * 1.1 + uTid * 1.3)) * 0.03 - 0.07) * farve.a;
  vUv = uv; vData = farve; vVerden = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const VAND_F = /* glsl */`
uniform sampler2D map;
uniform float uTid;
uniform vec3 uGrund, uDyb, uSolLys, uHimmelLys, uSolFarve;
varying vec2 vUv;
varying vec4 vData;
varying vec3 vVerden;
${HIMMEL_GLSL}
void main() {
  float a = smoothstep(0.2, 0.5, texture2D(map, vUv + vec2(uTid * 0.05, uTid * 0.13)).g);
  float b = smoothstep(0.2, 0.5, texture2D(map, vUv * 0.71 + vec2(0.37 - uTid * 0.08, uTid * 0.05)).g);
  float top = vData.a, dyb = vData.g;
  vec3 V = normalize(cameraPosition - vVerden);
  vec3 n = normalize(vec3((a - b) * 0.35, 1.0, (a + b - 1.0) * 0.25));
  float fres = top * pow(1.0 - clamp(dot(V, n), 0.0, 1.0), 5.0);
  vec3 c = mix(uGrund, uDyb, dyb) * (0.9 + (a + b) * 0.1);
  c = mix(c, himmelFarve(reflect(-V, n)), fres * 0.4);
  float glimt = top * pow(max(dot(reflect(-uSol, n), V), 0.0), 140.0) * uSolSynlig;
  float skum = top * smoothstep(0.78, 0.97, vData.b + (a - 0.5) * 0.25 + sin(uTid * 1.6 + vVerden.x * 0.9 + vVerden.z * 0.7) * 0.05);
  c = c * pow(vData.r, 2.2) * mix(uHimmelLys, uSolLys, 0.6);
  c = mix(c, vec3(0.92) * mix(uHimmelLys, uSolLys, 0.7), skum * 0.7) + uSolFarve * glimt * 1.4;
  float alfa = clamp(mix(0.74, 0.94, dyb) + fres * 0.2 + skum * 0.3 + glimt, 0.0, 1.0);
  gl_FragColor = vec4(taage(c, vVerden), alfa);
  #include <colorspace_fragment>
}`;

const HIMMEL_V = /* glsl */`
varying vec3 vRetning;
void main() { vRetning = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const HIMMEL_F = /* glsl */`
uniform vec3 uSolFarve;
uniform float uSolStr;
varying vec3 vRetning;
${HIMMEL_GLSL}
void main() {
  vec3 d = normalize(vRetning);
  vec3 c = d.y < 0.0 ? mix(uHorisont, uHorisont * 0.82, min(-d.y * 4.0, 1.0)) : himmelFarve(d);
  float cs = dot(d, uSol);
  if (cs > 0.9 && uSolSynlig > 0.5) {                                 // den firkantede sol, med en lille kant
    vec3 h = normalize(cross(uSol, vec3(0.0, 1.0, 0.0))), o = cross(h, uSol);
    vec2 q = vec2(dot(d, h), dot(d, o)) / cs;
    float m = max(abs(q.x), abs(q.y));
    if (m < uSolStr) c = uSolFarve * (m < uSolStr * 0.78 ? 1.0 : 0.84);
  }
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

const SKY_V = /* glsl */`
attribute vec3 farve;
varying vec3 vLys, vVerden;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vLys = farve; vVerden = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const SKY_F = /* glsl */`
uniform vec3 uFarve, uSolLys, uHimmelLys;
varying vec3 vLys, vVerden;
${HIMMEL_GLSL}
void main() {
  vec3 v = vVerden - cameraPosition;
  vec3 c = uFarve * vLys * mix(uHimmelLys, uSolLys, 0.6);
  gl_FragColor = vec4(mix(c, himmelFarve(normalize(v)), smoothstep(90.0, 190.0, length(v.xz))), 1.0);
  #include <colorspace_fragment>
}`;

// ---------- Fælles værdier til alle shaderne (tid, sol, himmel og tåge) ----------
export function lavFælles(cfg, skyStøj) {
  return {
    uTid: { value: 0 }, uSol: { value: SOL.clone() }, uSolSynlig: { value: cfg.sol ? 1 : 0 },
    uHimmelTop: { value: new THREE.Color(cfg.himmel[0]) }, uHorisont: { value: new THREE.Color(cfg.himmel[1]) },
    uGloed: { value: new THREE.Color(cfg.sol || "#ff9a60").multiplyScalar(0.9) },
    uTaageNaer: { value: cfg.tåge[0] }, uTaageFjern: { value: cfg.tåge[1] * 1.15 },
    uSolLys: { value: new THREE.Color(1, 1, 1) }, uHimmelLys: { value: new THREE.Color(1, 1, 1) },
    uSkyStoej: { value: skyStøj }, uSolFarve: { value: new THREE.Color(cfg.sol || "#ffffff").multiplyScalar(1.5) },
    uBlokLys: { value: new THREE.Color(1.3, 0.74, 0.36) },                  // farven på lyset fra fakler og bål
  };
}

// Tid på dagen (kun til mockuppen — i spillet styrer dagnat.js det samme)
export function sætTid(U, cfg, tid) {
  const C = h => new THREE.Color(h);
  if (!cfg.sol) {                    // verdener uden sol (fx Underverdenen) har deres egen himmel hele døgnet — natten gør dem bare mørkere
    const k = tid === "nat" ? 0.4 : tid === "aften" ? 0.7 : 1;
    U.uSolLys.value.setRGB(1.05 * k, k, 0.92 * k); U.uHimmelLys.value.setRGB(0.96 * k, k, 1.06 * k);
    U.uHimmelTop.value.copy(C(cfg.himmel[0])).multiplyScalar(0.5 + 0.5 * k); U.uHorisont.value.copy(C(cfg.himmel[1])).multiplyScalar(0.5 + 0.5 * k);
    U.uGloed.value.copy(C("#ff9a60")).multiplyScalar(0.9); U.uSolSynlig.value = 0;
    return;
  }
  if (tid === "aften") {
    U.uSolLys.value.setRGB(1.3, 0.78, 0.5); U.uHimmelLys.value.setRGB(0.62, 0.55, 0.74);
    U.uHimmelTop.value.copy(C("#34488f")); U.uHorisont.value.copy(C("#ffa266")); U.uGloed.value.copy(C("#ff7a3a"));
    U.uSolFarve.value.copy(C("#ffb46a")).multiplyScalar(1.4); U.uSolSynlig.value = 1;
  } else if (tid === "nat") {
    U.uSolLys.value.setRGB(0.3, 0.38, 0.62); U.uHimmelLys.value.setRGB(0.2, 0.25, 0.46);
    U.uHimmelTop.value.copy(C("#070b24")); U.uHorisont.value.copy(C("#1d2856")); U.uGloed.value.copy(C("#5a6ab0")).multiplyScalar(0.35);
    U.uSolFarve.value.copy(C("#eef2ff")).multiplyScalar(1.1); U.uSolSynlig.value = 1;
  } else {
    U.uSolLys.value.setRGB(1.05, 1, 0.92); U.uHimmelLys.value.setRGB(0.96, 1, 1.06);   // en anelse varm sol og kølig skygge
    U.uHimmelTop.value.copy(C(cfg.himmel[0])); U.uHorisont.value.copy(C(cfg.himmel[1]));
    U.uGloed.value.copy(C(cfg.sol || "#ff9a60")).multiplyScalar(0.9);
    U.uSolFarve.value.copy(C(cfg.sol || "#ffffff")).multiplyScalar(1.5); U.uSolSynlig.value = cfg.sol ? 1 : 0;
  }
}

// ---------- Materialerne til hvert lag ----------
export function lavMaterialer(nyAtlas, anim, cfg, U) {
  const blok = (defines, map, ekstra = {}) => new THREE.ShaderMaterial({
    uniforms: { ...U, map: { value: map }, uAtlasStr: { value: new THREE.Vector2(...nyAtlas.str) }, uUvSkala: { value: new THREE.Vector2(1, 1) }, uUvFlyt: { value: new THREE.Vector2() }, uOpacitet: { value: 1 } },
    defines: { ALFA: "0.5", ...defines }, vertexShader: BLOK_V, fragmentShader: BLOK_F, ...ekstra,
  });
  const hav = new THREE.Color(cfg.hav || "#3f8fe0"), choko = cfg.vand === "chokolade";
  const M = {
    fast: blok({ ATLAS: "", SKYSKYGGE: "" }, nyAtlas.tekstur),
    blad: blok({ ATLAS: "", SVAJ: "" }, nyAtlas.tekstur),
    plante: blok({ ATLAS: "", SVAJ: "" }, nyAtlas.tekstur, { side: THREE.DoubleSide }),
    lys: blok({ ATLAS: "", GLOED: "" }, nyAtlas.tekstur),
    lava: blok({ GLOED: "" }, anim.lava),
    ild: blok({ GLOED: "", ALFA: "0.4" }, anim.ild, { side: THREE.DoubleSide }),
    portal: blok({ GLOED: "", ALFA: "0.01" }, anim.portal, { side: THREE.DoubleSide, transparent: true, depthWrite: false }),
    vand: new THREE.ShaderMaterial({
      uniforms: { ...U, map: { value: choko ? anim.chokolade : anim.vand },
        uGrund: { value: choko ? new THREE.Color("#8a5a30") : hav.clone().lerp(new THREE.Color("#18b6dc"), 0.6) },
        uDyb: { value: choko ? new THREE.Color("#3a1e0c") : hav.clone().multiplyScalar(0.42) } },
      vertexShader: VAND_V, fragmentShader: VAND_F, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    }),
  };
  M.ild.uniforms.uUvSkala.value.set(1, 1 / anim.rammer);
  M.portal.uniforms.uUvSkala.value.set(1, 1 / anim.portalRammer);
  M.portal.uniforms.uOpacitet.value = 0.85;
  return M;
}
export function animerMaterialer(M, anim, t) {
  M.lava.uniforms.uUvFlyt.value.set(t * 0.03, t * 0.06);
  M.ild.uniforms.uUvFlyt.value.set(0, (Math.floor(t * 9) % anim.rammer) / anim.rammer);
  M.portal.uniforms.uUvFlyt.value.set(t * 0.15, (Math.floor(t * 8) % anim.portalRammer) / anim.portalRammer);
}

// ---------- Verdenen med det nye lys ----------
// Blokkene og alt det andet er som i verden.js — kun 3D-modellen af klumperne bygges anderledes.
export class NyVerden extends Verden {
  constructor(frø, atlas, nyAtlas, materialer, scene, mål, cfg) {
    super(frø, atlas, materialer.fast, scene, mål);
    Object.assign(this, { nyAtlas, nyMat: materialer, lysOps: lysOpsætning(cfg) });
    this.tintStøj = lavStøj(frø + 99);
    this.højeste = this.BY - 1;                                    // den højeste blok i verdenen (skyggerne stopper dér)
    this.kilder = new Map();                                       // klump → lyskilderne i den: [x, y, z, niveau, …]
    this.toppe = null;                                             // den højeste blok, der dækker for himlen, i hver søjle
    // Arbejdspladser, der genbruges for hver klump (så det ikke koster ny hukommelse at bygge)
    this.solCache = { x0: 0, y0: 0, z0: 0, v: new Int8Array(18 * 18 * 18) };   // klumpen og en kant på én blok
    this.hLys = new Uint8Array(HR * HR * HR);                      // dagslyset omkring klumpen
    this.bLys = new Uint8Array(BR * BR * BR);                      // lyset fra lyskilderne omkring klumpen
    this.kø = new Int32Array(HR * HR * HR);
    this.bøtter = Array.from({ length: LMAX + 1 }, () => []);
    this.ud = [0, 0, 0];
  }
  // Hukommelsen til lyset (arbejdspladserne og listen over lyskilder)
  get lysBytes() {
    let n = 0;
    for (const l of this.kilder.values()) n += l.length * 8;
    return n + this.hLys.byteLength + this.bLys.byteLength + this.kø.byteLength + (this.toppe?.byteLength || 0) + this.solCache.v.byteLength;
  }
  // Kaldes efter generer(): hvor højt er det højeste, der kan kaste skygge — og hvor er alle lyskilderne?
  målHøjde() {
    this.højeste = this.BY - 1;
    this.toppe = new Int16Array(this.BX * this.BZ);
    let h = 0;
    for (let x = 0; x < this.BX; x++) for (let z = 0; z < this.BZ; z++) h = Math.max(h, this.toppe[x + z * this.BX] = this.søjleTop(x, z));
    this.højeste = h;
    this.kilder.clear();
    const d = this.data;
    if (!d) return;
    const BX = this.BX, lag = BX * this.BZ;
    for (let i = 0; i < d.length; i++) {
      if (!LYS[d[i]]) continue;
      const x = i % BX, z = Math.floor(i / BX) % this.BZ, y = Math.floor(i / lag);
      if (this.væske[d[i]] === "lava" && this.væske[this.hent(x, y + 1, z)] === "lava") continue;   // kun lavaens overflade lyser
      this.tilføjKilde(x, y, z, d[i]);
    }
  }
  tilføjKilde(x, y, z, id) {
    const k = klumpNøgle(x, y, z);
    if (!this.kilder.has(k)) this.kilder.set(k, []);
    this.kilder.get(k).push(x, y, z, LYS[id]);
  }
  fjernKilde(x, y, z) {
    const k = klumpNøgle(x, y, z), l = this.kilder.get(k);
    if (!l) return;
    for (let q = 0; q < l.length; q += 4) if (l[q] === x && l[q + 1] === y && l[q + 2] === z) { l.splice(q, 4); break; }
    if (!l.length) this.kilder.delete(k);
  }
  // Er der en lyskilde, hvis lys kan nå hen til (x, y, z)?
  kildeNær(x, y, z) {
    const cx = x >> 4, cy = y >> 4, cz = z >> 4;
    for (let i = cx - 1; i <= cx + 1; i++) for (let j = cy - 1; j <= cy + 1; j++) for (let k = cz - 1; k <= cz + 1; k++) {
      const l = this.kilder.get(`${i},${j},${k}`);
      if (l) for (let q = 0; q < l.length; q += 4) if (Math.abs(l[q] - x) + Math.abs(l[q + 1] - y) + Math.abs(l[q + 2] - z) < l[q + 3]) return true;
    }
    return false;
  }
  // Markér alle klumper i en kasse til at blive bygget om
  snavsBoks(x0, y0, z0, x1, y1, z1) {
    for (let cx = Math.max(0, x0 >> 4); cx <= x1 >> 4; cx++) for (let cy = Math.max(0, y0 >> 4); cy <= y1 >> 4; cy++)
      for (let cz = Math.max(0, z0 >> 4); cz <= z1 >> 4; cz++) this.snavs(cx, cy, cz);
  }
  // Når en blok skifter, kan lyset og skyggerne ændre sig i klumperne omkring den — de bygges om lidt efter lidt
  sæt(x, y, z, id) {
    const før = this.hent(x, y, z), topFør = this.topAf(x, z);
    const sket = super.sæt(x, y, z, id);
    if (!sket) return false;
    if (y > this.højeste) this.højeste = y;
    if (this.toppe && this.inde(x, y, z)) this.toppe[x + z * this.BX] = this.søjleTop(x, z);
    if (!this.data) return true;
    if (LYS[før]) this.fjernKilde(x, y, z);
    if (LYS[id]) this.tilføjKilde(x, y, z, id);
    const r = LYS[før] || LYS[id] || this.kildeNær(x, y, z) ? LMAX : HMAX;     // lyset fra lyskilder og dagslyset
    this.snavsBoks(x - r, y - r, z - r, x + r, y + r, z + r);
    const topNu = this.topAf(x, z);                                             // et hul i loftet: dagslyset falder ned
    if (topNu !== topFør) this.snavsBoks(x - HMAX, 0, z - HMAX, x + HMAX, Math.max(topNu, topFør), z + HMAX);
    for (let t = 4; t <= 40; t += 4) {                                          // skyggen bag blokken (væk fra solen)
      const sx = Math.floor(x - SX * t), sy = Math.floor(y - SY * t), sz = Math.floor(z - SZ * t);
      if (sy >= 0) this.snavs(sx >> 4, sy >> 4, sz >> 4);
    }
    return true;
  }
  fjernKlump(nøgle) {
    for (const lag of NYE_LAG) this.fjernLag(lagNøgle(nøgle, lag));
    this.gløder.delete(nøgle);
  }
  ryd() {
    for (const m of this.klumper.values()) { this.scene.remove(m); m.geometry.dispose(); }
    this.klumper.clear(); this.gløder.clear(); this.snavset.clear();
  }

  // Den højeste blok, der dækker for himlen, i en søjle (regnes én gang og huskes i toppe — uden for verdenen er der ingen)
  søjleTop(x, z) {
    for (let y = Math.min(this.BY - 1, this.højeste); y >= 0; y--) if (this.dækker[this.hent(x, y, z)]) return y;
    return -1;
  }
  topAf(x, z) {
    if (!this.toppe) return this.søjleTop(x, z);
    return x < 0 || z < 0 || x >= this.BX || z >= this.BZ ? -1 : this.toppe[x + z * this.BX];
  }
  // Kan midten af en celle se solen? En stråle går mod solen, blok for blok, indtil den rammer noget (skygge),
  // kommer over det højeste i verdenen, eller har gået 40 skridt (længere skygger er der ingen, der savner).
  solFri(px, py, pz) {
    let x = Math.floor(px), y = Math.floor(py), z = Math.floor(pz);
    const sx = SX > 0 ? 1 : -1, sz = SZ > 0 ? 1 : -1, tdx = Math.abs(1 / SX), tdy = 1 / SY, tdz = Math.abs(1 / SZ);
    let tx = (sx > 0 ? x + 1 - px : px - x) * tdx, ty = (y + 1 - py) * tdy, tz = (sz > 0 ? z + 1 - pz : pz - z) * tdz;
    const maksY = Math.min(this.BY - 1, this.højeste), d = this.data, BX = this.BX, BZ = this.BZ, lag = BX * BZ, dk = this.dækker;
    for (let i = 0; i < 40; i++) {
      if (tx < ty && tx < tz) { x += sx; tx += tdx; } else if (ty < tz) { y++; ty += tdy; } else { z += sz; tz += tdz; }
      if (y > maksY) return 1;
      if (d) { if (x >= 0 && z >= 0 && x < BX && z < BZ && dk[d[x + z * BX + y * lag]]) return 0; }   // hurtig vej (alene)
      else if (dk[this.hent(x, y, z)]) return 0;
    }
    return 1;
  }
  // Sol i en celle — huskes for klumpen, så hver celle kun regnes én gang
  solCelle(x, y, z) {
    const c = this.solCache, i = (x - c.x0) + (y - c.y0) * 18 + (z - c.z0) * 324;
    if (x < c.x0 || y < c.y0 || z < c.z0 || x >= c.x0 + 18 || y >= c.y0 + 18 || z >= c.z0 + 18) return this.solFri(x + 0.5, y + 0.5, z + 0.5);
    if (c.v[i] < 0) c.v[i] = this.solFri(x + 0.5, y + 0.5, z + 0.5);
    return c.v[i];
  }

  // Dagslyset i og omkring klumpen (regnes først, når en side under et tag eller i en hule skal bruge det).
  // Celler under et tag, der har åben himmel lige ved siden af, får næsten fuldt dagslys — og derfra breder
  // det sig ét trin svagere for hver blok. 255 betyder "ikke en luftcelle under tag".
  lavDagslys() {
    this.hKlar = true;
    const h = this.hLys, kø = this.kø, dk = this.dækker, rx = this.kx - HMAX, ry = this.ky - HMAX, rz = this.kz - HMAX;
    h.fill(0);
    let n = 0;
    for (let z = 0; z < HR; z++) for (let x = 0; x < HR; x++) {
      const wx = rx + x, wz = rz + z, top = this.topAf(wx, wz);
      const nabo = Math.min(this.topAf(wx - 1, wz), this.topAf(wx + 1, wz), this.topAf(wx, wz - 1), this.topAf(wx, wz + 1));
      for (let wy = Math.max(nabo + 1, ry, 0); wy <= Math.min(top, ry + HR - 1); wy++) {
        if (dk[this.hent(wx, wy, wz)]) continue;
        const i = x + (wy - ry) * HR + z * HR * HR;
        h[i] = HMAX - 1; kø[n++] = i;
      }
    }
    for (let k = 0; k < n; k++) {
      const i = kø[k], l = h[i] - 1;
      if (l <= 0) continue;
      const x = i & 31, y = (i >> 5) & 31, z = i >> 10;
      for (let r = 0; r < 18; r += 3) {
        const nx = x + NB[r], ny = y + NB[r + 1], nz = z + NB[r + 2];
        if (nx < 0 || ny < 0 || nz < 0 || nx >= HR || ny >= HR || nz >= HR) continue;
        const j = nx + ny * HR + nz * HR * HR;
        if (h[j]) continue;
        const wx = rx + nx, wy = ry + ny, wz = rz + nz;
        if (wy > this.topAf(wx, wz) || dk[this.hent(wx, wy, wz)]) { h[j] = 255; continue; }
        h[j] = l; kø[n++] = j;
      }
    }
  }
  dagslysCelle(x, y, z) {
    if (y > this.topAf(x, z)) return HMAX;                                       // åben himmel
    if (!this.hKlar) this.lavDagslys();
    const v = this.hLys[(x - this.kx + HMAX) + (y - this.ky + HMAX) * HR + (z - this.kz + HMAX) * HR * HR];
    return v === 255 ? 0 : v;
  }
  // Lyset fra lyskilderne i og omkring klumpen. Alle lyskilder, der kan nå klumpen, spreder deres lys på én
  // gang — de stærkeste først, så hver celle kun får sit lys én gang (det stærkeste, der når den).
  lavBloklys() {
    this.bKlar = true;
    const b = this.bLys, B = this.bøtter, dk = this.dækker, S = BR, rx = this.kx - LMAX, ry = this.ky - LMAX, rz = this.kz - LMAX;
    const ax = this.kx - 1, ay = this.ky - 1, az = this.kz - 1, bx = this.kx + 16, by = this.ky + 16, bz = this.kz + 16;
    const afstand = (x, y, z) => Math.max(0, ax - x, x - bx) + Math.max(0, ay - y, y - by) + Math.max(0, az - z, z - bz);
    let nogen = false;
    const cx = this.kx >> 4, cy = this.ky >> 4, cz = this.kz >> 4;
    for (let i = cx - 1; i <= cx + 1; i++) for (let j = cy - 1; j <= cy + 1; j++) for (let k = cz - 1; k <= cz + 1; k++) {
      const l = this.kilder.get(`${i},${j},${k}`);
      if (!l) continue;
      for (let q = 0; q < l.length; q += 4) {
        const x = l[q], y = l[q + 1], z = l[q + 2], n = l[q + 3];
        if (afstand(x, y, z) >= n) continue;                                     // for langt væk til at nå klumpen
        if (!nogen) { nogen = true; b.fill(0); }
        const p = (x - rx) + (y - ry) * S + (z - rz) * S * S;
        if (b[p] < n) { b[p] = n; B[n].push(p); }
      }
    }
    this.bTom = !nogen;
    if (!nogen) return;
    for (let l = LMAX; l >= 2; l--) {
      const kø = B[l], nl = l - 1;
      for (let k = 0; k < kø.length; k++) {
        const p = kø[k];
        if (b[p] !== l) continue;
        const x = p % S, t = (p - x) / S, y = t % S, z = (t - y) / S;
        for (let r = 0; r < 18; r += 3) {
          const nx = x + NB[r], ny = y + NB[r + 1], nz = z + NB[r + 2];
          if (nx < 0 || ny < 0 || nz < 0 || nx >= S || ny >= S || nz >= S) continue;
          const j = nx + ny * S + nz * S * S;
          if (b[j] >= nl) continue;
          const wx = rx + nx, wy = ry + ny, wz = rz + nz;
          if (afstand(wx, wy, wz) >= nl || dk[this.hent(wx, wy, wz)]) continue;    // kan ikke nå klumpen, eller en væg
          b[j] = nl;
          if (nl >= 2) B[nl].push(j);
        }
      }
      kø.length = 0;
    }
    B[1].length = 0;
  }
  bloklysCelle(x, y, z) {
    if (!this.bKlar) this.lavBloklys();
    if (this.bTom) return 0;
    return this.bLys[(x - this.kx + LMAX) + (y - this.ky + LMAX) * BR + (z - this.kz + LMAX) * BR * BR];
  }
  // Lyset i et hjørne: gennemsnittet af de luftceller foran hjørnet — sol, dagslys og lys fra lyskilder.
  // Det giver bløde skygger og bløde overgange fra lys til mørke (som "smooth lighting" i Minecraft).
  hjørneLys(x, y, z, F, c) {
    const bx = x + F.n[0], by = y + F.n[1], bz = z + F.n[2], [a, b] = F.t, d1 = [0, 0, 0], d2 = [0, 0, 0];
    d1[a] = c[a] ? 1 : -1; d2[b] = c[b] ? 1 : -1;
    let s = 0, h = 0, l = 0, n = 0;
    for (let k = 0; k < 4; k++) {
      const px = bx + (k & 1 ? d1[0] : 0) + (k & 2 ? d2[0] : 0), py = by + (k & 1 ? d1[1] : 0) + (k & 2 ? d2[1] : 0), pz = bz + (k & 1 ? d1[2] : 0) + (k & 2 ? d2[2] : 0);
      if (this.dækker[this.hent(px, py, pz)]) continue;
      s += this.solCelle(px, py, pz); h += this.dagslysCelle(px, py, pz); l += this.bloklysCelle(px, py, pz); n++;
    }
    const u = this.ud;
    if (n) { u[0] = s / n; u[1] = h / n; u[2] = l / n; } else u[0] = u[1] = u[2] = 0;
    return u;
  }
  // Græs og blade er lidt gulere nogle steder og lidt blågrønnere andre steder
  tint(x, z) {
    const n = this.tintStøj(x / 22, z / 22);
    return [1.04 - n * 0.1, 1, 0.9 + n * 0.1];
  }

  bygKlump(cx, cy, cz) {
    const ox = cx * CS, oy = cy * CS, oz = cz * CS, L = {}, gløder = { ild: [], lava: [], portal: [] };
    for (const n of NYE_LAG) L[n] = nytLag();
    this.kx = ox; this.ky = oy; this.kz = oz; this.hKlar = false; this.bKlar = false;   // lyset regnes først, hvis det skal bruges
    const sc = this.solCache; sc.x0 = ox - 1; sc.y0 = oy - 1; sc.z0 = oz - 1; sc.v.fill(-1);
    for (let y = oy; y < oy + CS; y++) for (let z = oz; z < oz + CS; z++) for (let x = ox; x < ox + CS; x++) {
      const id = this.hent(x, y, z);
      if (!id) continue;
      const b = BLOKKE[id];
      if (!b) continue;
      if (b.væske === "vand") { this.nytVand(x, y, z, id, L.vand, ox, oy, oz); continue; }
      if (b.væske) {
        this.væskeFlader(x, y, z, id, L.lava);
        if (this.væske[this.hent(x, y + 1, z)] !== "lava") gløder.lava.push([x, y, z]);
        continue;
      }
      if (b.ild) { this.flammer(x, y, z, L.ild); gløder.ild.push([x, y, z]); continue; }
      if (b.portal) { this.portalFlade(x, y, z, L.portal); gløder.portal.push([x, y, z]); continue; }
      if (FORM[id]) { this.lysModel(x, y, z, id, L, ox, oy, oz); continue; }
      if (b.kryds) { this.nyPlante(x, y, z, id, b.lyser ? L.lys : L.plante, b.lyser, ox, oy, oz); continue; }
      this.blokFlader(x, y, z, id, b, b.lyser ? L.lys : BLAD[id] ? L.blad : L.fast, ox, oy, oz);
    }
    const nøgle = `${cx},${cy},${cz}`;
    for (const navn of NYE_LAG) this.sætLag(nøgle, navn, L[navn]);
    if (gløder.ild.length || gløder.lava.length || gløder.portal.length) this.gløder.set(nøgle, gløder); else this.gløder.delete(nøgle);
  }

  // En almindelig blok: hver synlig side får sol (med skygge), dagslys, lys fra lyskilder og hjørneskygge i alle fire hjørner
  blokFlader(x, y, z, id, b, { pos, uv, farve, idx }, ox, oy, oz) {
    const O = this.lysOps, blad = BLAD[id];
    for (let f = 0; f < 6; f++) {
      const F = FLADER[f];
      const nid = this.hent(x + F.n[0], y + F.n[1], z + F.n[2]);
      if (this.dækker[nid] || (b.gennemsigtig && nid === id)) continue;
      const [u0, v0, u1, v1] = this.nyAtlas.uv(id, F.side), s = pos.length / 3, ao = [];
      const tint = f === 0 && GRØN.has(id) ? this.tint(x, z) : null;
      const jit = NATUR[id] ? 1 + (hash(x, y, z) - 0.5) * 0.07 : 1;
      for (let k = 0; k < 4; k++) {
        const c = F.v[k];
        pos.push((x - ox + c[0]) * 16, (y - oy + c[1]) * 16, (z - oz + c[2]) * 16);
        if (b.lyser) { ao.push(3); farve.push(KOD1, KOD1, KOD1, 0); continue; }
        const a = this.ao(x, y, z, F, c), aoF = AO_NY[a];
        ao.push(a);
        const [sol, dag, blok] = this.hjørneLys(x, y, z, F, c), hF = dagslys(dag);
        const sS = F.sol > 0 ? F.sol * sol * (0.6 + 0.4 * aoF) : 0, sH = F.himmel * hF * aoF, sJ = F.jord * hF * aoF;
        const sG = GULV * (1 - hF) * F.skygge * aoF;                              // det svage skær i mørke huler
        const rgb = [0, 1, 2].map(i => (O.sol[i] * sS + O.himmel[i] * sH + O.jord[i] * sJ + HULE[i] * sG) * (tint ? tint[i] : 1) * jit);
        const andel = (sS * O.solLum) / (sS * O.solLum + sH * O.himmelLum + sJ * O.jordLum + sG * 0.8 + 1e-4);
        const bl = Math.round(Math.min(1, blok / LMAX * aoF * (0.55 + 0.45 * F.skygge)) * 15);
        farve.push(kod(rgb[0]), kod(rgb[1]), kod(rgb[2]), (blad ? 5 : Math.round(andel * 15)) * 16 + bl);
      }
      uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
      if (ao[0] + ao[2] < ao[1] + ao[3]) idx.push(s + 1, s + 2, s + 3, s + 1, s + 3, s);
      else idx.push(s, s + 1, s + 2, s, s + 2, s + 3);
    }
  }

  // Blomster og græs: to flader på kryds, der svajer i toppen (tegnes fra begge sider af materialet)
  nyPlante(x, y, z, id, { pos, uv, farve, idx }, lyser, ox, oy, oz) {
    const [u0, v0, u1, v1] = this.nyAtlas.uv(id, "side"), O = this.lysOps;
    let top = [KOD1, KOD1, KOD1], bund = top, bl = 0;
    if (!lyser) {
      const hF = dagslys(this.dagslysCelle(x, y, z)), sol = SY * 0.9 * this.solCelle(x, y, z), sG = GULV * (1 - hF) * 0.9;
      const tint = GRØN.has(id) ? this.tint(x, z) : [1, 1, 1], jit = 1 + (hash(x, y, z) - 0.5) * 0.1;
      const l = [0, 1, 2].map(i => (O.sol[i] * sol + O.himmel[i] * hF + HULE[i] * sG) * tint[i] * jit);
      top = l.map(kod); bund = l.map(v => kod(v * 0.75));
      bl = Math.round(Math.min(1, this.bloklysCelle(x, y, z) / LMAX) * 15);
    }
    for (const q of KRYDS) for (const vend of lyser ? [false, true] : [false]) {
      const s = pos.length / 3;
      for (const c of q) {
        pos.push(Math.round((x - ox + c[0]) * 16), (y - oy + c[1]) * 16, Math.round((z - oz + c[2]) * 16));
        const f = c[1] ? top : bund;
        farve.push(f[0], f[1], f[2], lyser ? 0 : (c[1] ? 15 : 0) * 16 + bl);
      }
      uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
      if (vend) idx.push(s, s + 2, s + 1, s, s + 3, s + 2); else idx.push(s, s + 1, s + 2, s, s + 2, s + 3);
    }
  }

  // Vand: hjørnerne husker, hvor dybt vandet er, og om det rører kysten (så shaderen kan lave skum)
  nytVand(x, y, z, id, { pos, uv, farve, idx }, ox, oy, oz) {
    const fuld = this.væske[this.hent(x, y + 1, z)] === "vand";
    const h = fuld ? [1, 1, 1, 1] : [this.hjørne(x, y, z, "vand"), this.hjørne(x + 1, y, z, "vand"), this.hjørne(x + 1, y, z + 1, "vand"), this.hjørne(x, y, z + 1, "vand")];
    const topH = (a, b) => h[a ? (b ? 2 : 1) : (b ? 3 : 0)];
    let d = 0;
    while (d < 6 && this.væske[this.hent(x, y - 1 - d, z)] === "vand") d++;
    const dyb = Math.round(Math.min(1, (d + 0.6) / 5) * 255), hF = dagslys(this.dagslysCelle(x, y, z));
    for (let f = 0; f < 6; f++) {
      const F = FLADER[f], nid = this.hent(x + F.n[0], y + F.n[1], z + F.n[2]);
      if (this.væske[nid] === "vand") continue;
      if (F.n[1] !== 1 && this.dækker[nid]) continue;
      const s = pos.length / 3, top = F.n[1] === 1, skygge = F.skygge * (0.25 + 0.75 * hF);   // mørkt vand inde i en hule
      for (const c of F.v) {
        const vy = c[1] ? topH(c[0], c[2]) : 0;
        pos.push((x - ox + c[0]) * 16, Math.round((y - oy + vy) * 16), (z - oz + c[2]) * 16);
        if (F.n[1]) uv.push(x + c[0], z + c[2]); else if (F.n[0]) uv.push(z + c[2], y + vy); else uv.push(x + c[0], y + vy);
        let skum = 0;
        if (top) for (const [dx, dz] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) if (this.fast[this.hent(x + c[0] + dx, y, z + c[2] + dz)]) skum = 255;
        farve.push(Math.round(skygge * 255), dyb, skum, top ? 255 : 0);
      }
      idx.push(s, s + 1, s + 2, s, s + 2, s + 3);
    }
  }

  // ---------- Lyskilder med deres egen lille 3D-model: fakkel, lanterne, stearinlys og bål ----------
  // Et udsnit af et felt i atlasset, i pixels fra øverste venstre hjørne (drej: teksturen ligger på tværs)
  del(id, side, px0, py0, px1, py1, drej = false) {
    const [u0, v0, u1, v1] = this.nyAtlas.uv(id, side);                          // v0 er bunden af feltet, v1 toppen
    const u = p => Math.round(u0 + (u1 - u0) * p / 16), v = p => Math.round(v1 + (v0 - v1) * p / 16);
    return [u(px0), v(py1), u(px1), v(py0), drej];
  }
  // En lille kasse (mål i pixels, 0–16). uvAf(side) giver teksturen til hver side (null = ingen side).
  kasse({ pos, uv, farve, idx }, x, y, z, ox, oy, oz, [x0, y0, z0, x1, y1, z1], uvAf) {
    for (let f = 0; f < 6; f++) {
      const t = uvAf(f);
      if (!t) continue;
      const F = FLADER[f], s = pos.length / 3, l = kod(0.55 + 0.45 * F.skygge);
      for (const c of F.v) {
        pos.push((x - ox) * 16 + (c[0] ? x1 : x0), (y - oy) * 16 + (c[1] ? y1 : y0), (z - oz) * 16 + (c[2] ? z1 : z0));
        farve.push(l, l, l, 0);
      }
      const [u0, v0, u1, v1, drej] = t;
      if (drej) uv.push(u0, v0, u0, v1, u1, v1, u1, v0); else uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
      idx.push(s, s + 1, s + 2, s, s + 2, s + 3);
    }
  }
  // Små flammer: to flader på kryds i en kasse (pixels), som blafrer med ild-materialet
  småFlammer({ pos, uv, farve, idx }, x, y, z, x0, z0, x1, z1, y0, y1) {
    const a = [x + x0 / 16, z + z0 / 16], b = [x + x1 / 16, z + z1 / 16], Y0 = y + y0 / 16, Y1 = y + y1 / 16;
    for (const [p, q] of [[a, b], [[b[0], a[1]], [a[0], b[1]]]]) {
      const s = pos.length / 3;
      pos.push(p[0], Y0, p[1], q[0], Y0, q[1], q[0], Y1, q[1], p[0], Y1, p[1]);
      farve.push(1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1);
      uv.push(0, 0.02, 1, 0.02, 1, 0.98, 0, 0.98);
      idx.push(s, s + 1, s + 2, s, s + 2, s + 3);
    }
  }
  // Står lyskilden op ad en væg uden noget under sig? Så giver den retningen mod væggen.
  vægVed(x, y, z) {
    if (this.fast[this.hent(x, y - 1, z)]) return null;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (this.dækker[this.hent(x + dx, y, z + dz)]) return [dx, dz];
    return null;
  }
  lysModel(x, y, z, id, L, ox, oy, oz) {
    const lag = L.lys, form = FORM[id], D = (...p) => this.del(id, "side", ...p), K = (m, uvAf) => this.kasse(lag, x, y, z, ox, oy, oz, m, uvAf);
    if (form === "fakkel") {
      // en pind med en glød i toppen — ved en væg sidder den lidt højere i en lille holder
      const væg = this.vægVed(x, y, z), dx = væg ? væg[0] : 0, dz = væg ? væg[1] : 0;
      const mx = 7 + dx * 5, mz = 7 + dz * 5, y0 = væg ? 3 : 0;
      K([mx, y0, mz, mx + 2, y0 + 10, mz + 2], f => (f === 1 ? null : f === 0 ? D(7, 6, 9, 8) : D(7, 6, 9, 16)));
      if (væg) {
        const hx = dx > 0 ? [mx + 2, 16] : dx < 0 ? [0, mx] : [mx, mx + 2], hz = dz > 0 ? [mz + 2, 16] : dz < 0 ? [0, mz] : [mz, mz + 2];
        K([hx[0], y0 + 3, hz[0], hx[1], y0 + 5, hz[1]], () => D(8, 12, 9, 14));
      }
      this.småFlammer(L.ild, x, y, z, mx - 1, mz - 1, mx + 3, mz + 3, y0 + 9, y0 + 15);
    } else if (form === "lanterne") {
      // et glas med lyset i, et låg og en hank — under et loft hænger den i en kæde
      const hænger = this.dækker[this.hent(x, y + 1, z)] && !this.fast[this.hent(x, y - 1, z)], y0 = hænger ? 2 : 0, metal = D(6, 7, 10, 8);
      K([5, y0, 5, 11, y0 + 8, 11], f => (f < 2 ? metal : D(5, 8, 11, 16)));
      K([6, y0 + 8, 6, 10, y0 + 10, 10], f => (f === 1 ? null : D(6, 6, 10, 8)));
      if (hænger) K([7, y0 + 10, 7, 9, 16, 9], f => (f < 2 ? null : metal));
      else K([7, 10, 7, 9, 12, 9], f => (f === 1 ? null : metal));
    } else if (form === "stearinlys") {
      // en messingskål, selve lyset, en væge og en lille flamme
      K([4, 0, 4, 12, 1, 12], () => D(4, 15, 12, 16));
      K([6, 1, 6, 10, 8, 10], f => (f === 1 ? null : f === 0 ? D(6, 8, 10, 9) : D(6, 8, 10, 15)));
      K([7, 8, 7, 9, 9, 9], f => (f === 1 ? null : D(7, 7, 9, 8)));
      this.småFlammer(L.ild, x, y, z, 6, 6, 10, 10, 8, 14);
    } else if (form === "ildsted") {
      // aske og gløder, fire brændestykker på kryds og store flammer
      const stamme = ID["Træstamme"], ende = this.del(stamme, "top", 6, 6, 10, 10);
      const bark = (f, langsX) => {
        if (langsX ? f === 2 || f === 3 : f === 4 || f === 5) return ende;          // enderne af brændet
        return this.del(stamme, "side", 6, 1, 10, 15, langsX ? true : f === 2 || f === 3);
      };
      K([2, 0, 2, 14, 1, 14], f => (f === 0 ? this.del(id, "top", 2, 2, 14, 14) : f === 1 ? null : this.del(id, "top", 2, 0, 14, 1)));
      for (const z0 of [2, 10]) K([1, 0, z0, 15, 4, z0 + 4], f => (f === 1 ? null : bark(f, true)));
      for (const x0 of [2, 10]) K([x0, 3, 1, x0 + 4, 7, 15], f => bark(f, false));
      this.småFlammer(L.ild, x, y, z, 2, 2, 14, 14, 1, 17);
    }
  }

  // Lav et lag om til en lille 3D-model: hjørner som 16-bit heltal (1/16 blok), farver som bytes
  sætLag(nøgle, navn, lag) {
    const k = lagNøgle(nøgle, navn);
    if (!lag.pos.length) { this.fjernLag(k); return; }
    const [cx, cy, cz] = nøgle.split(",").map(Number), ox = cx * CS, oy = cy * CS, oz = cz * CS;
    const n = lag.pos.length / 3, g = new THREE.BufferGeometry();
    let bytes = 0;
    const sæt = (navnA, arr, str, norm = false) => { g.setAttribute(navnA, new THREE.BufferAttribute(arr, str, norm).onUpload(frigiv)); bytes += arr.byteLength; };
    if (GAMLE_LAG.has(navn)) {                                       // lava, ild og portal: bygget som før — pak dem
      const p = new Uint16Array(n * 3), f = new Uint8Array(n * 4);
      for (let i = 0; i < n; i++) {
        p[i * 3] = Math.round((lag.pos[i * 3] - ox) * 16); p[i * 3 + 1] = Math.round((lag.pos[i * 3 + 1] - oy) * 16); p[i * 3 + 2] = Math.round((lag.pos[i * 3 + 2] - oz) * 16);
        const l = kod(linTilSkærm(lag.farve[i * 3])); f[i * 4] = f[i * 4 + 1] = f[i * 4 + 2] = l; f[i * 4 + 3] = 255;
      }
      sæt("position", p, 3); sæt("uv", new Float32Array(lag.uv), 2); sæt("farve", f, 4, true);
    } else {
      sæt("position", new Uint16Array(lag.pos), 3);
      sæt("uv", ATLAS_LAG.has(navn) ? new Uint16Array(lag.uv) : new Float32Array(lag.uv), 2, ATLAS_LAG.has(navn));
      sæt("farve", new Uint8Array(lag.farve), 4, true);
    }
    const idx = n > 65535 ? new Uint32Array(lag.idx) : new Uint16Array(lag.idx);
    g.setIndex(new THREE.BufferAttribute(idx, 1).onUpload(frigiv)); bytes += idx.byteLength;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(128, 128, 128), 240);   // hele klumpen (i 1/16 blok)
    let m = this.klumper.get(k);
    if (m) { m.geometry.dispose(); m.geometry = g; }
    else {
      m = new THREE.Mesh(g, this.nyMat[navn]);
      m.position.set(ox, oy, oz); m.scale.setScalar(1 / 16);
      m.matrixAutoUpdate = false; m.updateMatrix();
      if (navn === "vand" || navn === "portal") m.renderOrder = navn === "vand" ? 1 : 2;
      m.userData.midt = [ox + CS / 2, oz + CS / 2];
      this.scene.add(m); this.klumper.set(k, m);
    }
    m.userData.bytes = bytes; m.userData.hjørner = n; m.userData.trekanter = idx.length / 3;
  }
}

// ---------- Himlen: én kugle med en shader (farveforløb, sol og glød) ----------
export function lavHimmel(cfg, U) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...U, uSolStr: { value: (cfg.solStr || 36) / 500 } },
    vertexShader: HIMMEL_V, fragmentShader: HIMMEL_F, side: THREE.BackSide, depthWrite: false,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 12), mat);
  m.renderOrder = -1; m.frustumCulled = false;
  return m;
}
// Stjerner (om natten — og altid i verdener med stjerner)
export function lavStjerner() {
  const pos = [], R = rng(7);
  for (let i = 0; i < 700; i++) {
    const y = R() * 1.05 - 0.05, rr = Math.sqrt(Math.max(0, 1 - y * y)), a = R() * Math.PI * 2;
    pos.push(Math.cos(a) * rr * 250, y * 250, Math.sin(a) * rr * 250);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: "#ffffff", size: 2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0, depthWrite: false }));
  p.renderOrder = -1; p.frustumCulled = false;
  return p;
}

// ---------- Skyer: små bunker af kasser — hvide foroven og blålige forneden ----------
export function lavSkyer(cfg, frø, VX, VZ, U) {
  if (!cfg.skyer) return [];
  const R = rng(frø + 7), skyer = [];
  const mat = new THREE.ShaderMaterial({ uniforms: { ...U, uFarve: { value: new THREE.Color(cfg.skyer) } }, vertexShader: SKY_V, fragmentShader: SKY_F });
  for (let i = 0; i < 14; i++) {
    const w = 10 + Math.round(R() * 12), d = 7 + Math.round(R() * 8), kasser = [[0, 0, 0, w, 2, d]];
    for (let j = 0, n = 2 + Math.floor(R() * 3); j < n; j++) {
      const bw = 3 + Math.round(R() * w * 0.4), bd = 3 + Math.round(R() * d * 0.45), bh = 1 + Math.round(R() * 2);
      kasser.push([Math.round((R() - 0.5) * (w - bw)), 1 + bh / 2, Math.round((R() - 0.5) * (d - bd)), bw, bh, bd]);
    }
    kasser.push([0, -1.3, 0, Math.round(w * 0.6), 1, Math.round(d * 0.6)]);                  // en lille bug forneden
    const s = new THREE.Mesh(kasseGeometri(kasser), mat);
    s.position.set(VX / 2 - 92 + R() * 184, (cfg.skyHøjde || 44) + R() * 4, VZ / 2 - 92 + R() * 184);
    skyer.push(s);
  }
  return skyer;
}
function kasseGeometri(kasser) {
  const pos = [], farve = [], idx = [];
  for (const [x, y, z, w, h, d] of kasser) for (const F of FLADER) {
    const s = pos.length / 3, l = (F.n[1] > 0 ? [1, 1, 1] : F.n[1] < 0 ? [0.72, 0.77, 0.9] : [0.86, 0.88, 0.94].map(v => v + Math.max(0, F.sol) * 0.12)).map(v => Math.pow(v, 2.2));
    for (const c of F.v) { pos.push(x + (c[0] - 0.5) * w, y + (c[1] - 0.5) * h, z + (c[2] - 0.5) * d); farve.push(...l); }
    idx.push(s, s + 1, s + 2, s, s + 2, s + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("farve", new THREE.Float32BufferAttribute(farve, 3));
  g.setIndex(idx);
  return g;
}

// ---------- Havet: lavt og turkis ved kysten, mørkt længere ude ----------
// Hvert felt under havet får sin egen firkant med dybden i hjørnerne; havet uden for verdenen er ét stort, dybt stykke.
export function lavHav(verden, cfg, M) {
  if (!cfg.hav) return null;
  const { BX, BZ } = verden, top = new Int16Array(BX * BZ);
  for (let x = 0; x < BX; x++) for (let z = 0; z < BZ; z++) top[x + z * BX] = verden.topY(x, z);
  const erHav = (x, z) => x < 0 || z < 0 || x >= BX || z >= BZ || top[x + z * BX] < HAV;
  const dybde = (x, z) => (x < 0 || z < 0 || x >= BX || z >= BZ ? 4 : Math.max(0, Math.min(4, HAV - top[x + z * BX] - 1)));
  const lava = !!cfg.lavahav, pos = [], uv = [], farve = [], idx = [], hjørne = new Int32Array((BX + 1) * (BZ + 1)).fill(-1);
  const RUNDT = [[-1, -1], [0, -1], [-1, 0], [0, 0]];
  // Hvert hjørne husker dybden (16 trin) og om det rører kysten. Felter, hvor alle fire hjørner er ens,
  // slås sammen i rækker — så store verdener ikke får tusindvis af hjørner. Havfladen ligger stille
  // (krusningerne laves af shaderen), så de lange firkanter ikke giver sprækker.
  const data = (x, z) => {
    let d = 0, kyst = 0;
    for (const [dx, dz] of RUNDT) { d += dybde(x + dx, z + dz); if (!erHav(x + dx, z + dz)) kyst = 1; }
    return Math.round(d / 16 * 15) * 2 + kyst;
  };
  const ens = (x, z) => { const v = data(x, z); return v === data(x + 1, z) && v === data(x, z + 1) && v === data(x + 1, z + 1) ? v : -1; };
  const punkt = (x, z) => {                                        // et hjørne deles af felterne omkring det
    const k = x + z * (BX + 1);
    if (hjørne[k] >= 0) return hjørne[k];
    const v = data(x, z);
    pos.push(x, HAV, z); uv.push(x, z);
    farve.push(lava ? KOD1 : 255, Math.round((v >> 1) / 15 * 255), lava ? 255 : (v & 1) * 255, 0);
    return (hjørne[k] = pos.length / 3 - 1);
  };
  for (let z = 0; z < BZ; z++) for (let x = 0; x < BX;) {
    if (!erHav(x, z)) { x++; continue; }
    const v = ens(x, z);
    let x1 = x + 1;
    if (v >= 0) while (x1 < BX && erHav(x1, z) && ens(x1, z) === v) x1++;
    const a = punkt(x, z), b = punkt(x1, z), c = punkt(x1, z + 1), d = punkt(x, z + 1);
    idx.push(a, d, c, a, c, b);
    x = x1;
  }
  const str = Math.max(900, Math.max(BX, BZ) * 3), a = BX / 2 - str / 2, b = BX / 2 + str / 2, c = BZ / 2 - str / 2, e = BZ / 2 + str / 2;
  for (const [x0, z0, x1, z1] of [[a, c, 0, e], [BX, c, b, e], [0, c, BX, 0], [0, BZ, BX, e]]) {
    const s = pos.length / 3;
    for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) { pos.push(x, HAV, z); uv.push(x, z); farve.push(lava ? KOD1 : 255, 255, lava ? 255 : 0, 0); }
    idx.push(s, s + 3, s + 2, s, s + 2, s + 1);
  }
  const g = new THREE.BufferGeometry();
  const P = new Float32Array(pos), U2 = new Float32Array(uv), F = new Uint8Array(farve), I = new Uint32Array(idx);
  g.setAttribute("position", new THREE.BufferAttribute(P, 3).onUpload(frigiv));
  g.setAttribute("uv", new THREE.BufferAttribute(U2, 2).onUpload(frigiv));
  g.setAttribute("farve", new THREE.BufferAttribute(F, 4, true).onUpload(frigiv));
  g.setIndex(new THREE.BufferAttribute(I, 1).onUpload(frigiv));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(BX / 2, HAV, BZ / 2), str);
  const m = new THREE.Mesh(g, lava ? M.lava : M.vand);
  m.renderOrder = lava ? 0 : 1;
  m.userData.bytes = P.byteLength + U2.byteLength + F.byteLength + I.byteLength;
  return m;
}
