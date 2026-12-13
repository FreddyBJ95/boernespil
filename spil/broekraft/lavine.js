// ===== Laviner: en snebombe på en bakke sender en stor lavine af sne ned ad bakken =====
// Bruges både af tabletten (alene) og af Broekraft Server (sammen), så lavinen bliver den samme hos alle:
// lavLavine ser på landet omkring træfpunktet og laver en plan — en række bølger af sneblokke, der lægges ned
// én bølge ad gangen (BØLGE sekunder imellem). Ingen tilfældighed: samme land giver samme lavine.
// På en flad plet bliver det i stedet en stor sneeksplosion med en bunke sne hele vejen rundt.

export const BØLGE = 0.07;                       // sekunder mellem hver bølge
export const LAVINE_R = 48;                      // så langt fra træfpunktet kan lavinen nå (så mange blokke skal være hentet)
const MAKS = 900;                                // højst så mange sneblokke i én lavine

// Et fast "tilfældigt" tal mellem 0 og 1 for hvert sted (så lavinens kanter er ujævne, men ens hos alle)
function hash(x, z) {
  let n = (Math.imul(x, 374761393) + Math.imul(z, 668265263)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

// Må der lægges sne her? (luft, planter og vand — aldrig lava eller faste blokke)
export const lavineFri = (BLOKKE, id) => !id || !!BLOKKE[id]?.kryds || BLOKKE[id]?.væske === "vand";

// hent(x, y, z) → blokkens nummer · BLOKKE og ID fra blokke.js · BY: verdenens højde · x, y, z: hvor snebomben ramte
// Svar: { dx, dz (lavinens retning), flad (true = sneeksplosion), bølger: [[{ x, y, z }, …], …] }
export function lavLavine({ hent, BLOKKE, ID, BY, x, y, z }) {
  const fast = id => !!id && !BLOKKE[id]?.kryds && !BLOKKE[id]?.væske;
  // Den øverste faste blok i søjlen, fra højden fra og nedad
  const jord = (a, c, fra) => { for (let yy = Math.min(BY - 2, fra); yy > 0; yy--) if (fast(hent(a, yy, c))) return yy; return 0; };
  const px = Math.floor(x), pz = Math.floor(z), g0 = jord(px, pz, Math.floor(y) + 2);
  const bølger = [], brugt = new Set();
  let antal = 0;
  // Læg sne på jorden i søjlen (a, c): lag lag oven på hinanden, i bølge nr. n
  const sne = (n, a, c, g, lag) => {
    for (let d = 1; d <= lag && antal < MAKS; d++) {
      const yy = g + d, k = `${a},${yy},${c}`;
      if (yy >= BY - 1 || brugt.has(k) || !lavineFri(BLOKKE, hent(a, yy, c))) continue;
      brugt.add(k); antal++;
      (bølger[n] ||= []).push({ x: a, y: yy, z: c });
    }
  };

  // Hvilken vej går det mest nedad? (16 retninger, 6 og 12 blokke ud)
  let bedst = null;
  for (let i = 0; i < 16; i++) {
    const v = i * Math.PI / 8, dx = Math.cos(v), dz = Math.sin(v);
    const fald = g0 - jord(Math.round(px + dx * 6), Math.round(pz + dz * 6), g0 + 2) + (g0 - jord(Math.round(px + dx * 12), Math.round(pz + dz * 12), g0 + 2)) * 0.5;
    if (!bedst || fald > bedst.fald) bedst = { dx, dz, fald };
  }

  // Fladt: en stor sneeksplosion — ringe af sne, der bliver lavere udad
  if (!bedst || bedst.fald < 3) {
    for (let r = 0; r <= 7; r++) for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) {
      const d = Math.hypot(a, c);
      if (d > r || d <= r - 1 || (r > 5 && hash(px + a, pz + c) < 0.35)) continue;
      const g = jord(px + a, pz + c, g0 + 4);
      if (g > g0 + 3) continue;
      sne(r, px + a, pz + c, g, Math.max(1, Math.round(3.2 - d * 0.35)));
    }
    return { dx: 0, dz: 0, flad: true, bølger: bølger.filter(Boolean) };
  }

  // En lavine: en bred tunge af sne, der glider ned ad bakken og bliver bredere og bredere
  const { dx, dz } = bedst, tx = -dz, tz = dx;
  let cx = px + 0.5, cz = pz + 0.5, g = g0, k = 1;
  for (; k <= 40; k++) {
    cx += dx; cz += dz;
    const bx = Math.floor(cx), bz = Math.floor(cz), ny = jord(bx, bz, g + 3);
    if (ny > g + 1 || ny === 0) break;            // det går opad (eller ud over kanten af verden): lavinen stopper
    g = ny;
    const w = Math.min(6.5, 1.5 + k * 0.22);
    for (let s = -Math.ceil(w); s <= Math.ceil(w); s++) {
      const a = Math.floor(cx + tx * s), c = Math.floor(cz + tz * s);
      if (Math.abs(s) > w - 1 && hash(a, c) < 0.45) continue;   // ujævne kanter
      const gg = jord(a, c, g + 3);
      if (gg > g + 2 || gg === 0) continue;
      sne(k, a, c, gg, Math.abs(s) < w * 0.45 ? 2 : 1);
    }
  }
  // Bunken for enden: en stor, rund bunke sne, hvor lavinen stopper
  const ex = Math.floor(cx - dx), ez = Math.floor(cz - dz), eg = jord(ex, ez, g + 3);
  for (let a = -4; a <= 4; a++) for (let c = -4; c <= 4; c++) {
    const d = Math.hypot(a, c);
    if (d > 4.3) continue;
    const gg = jord(ex + a, ez + c, eg + 3);
    if (gg > eg + 2) continue;
    sne(k + Math.floor(d), ex + a, ez + c, gg, Math.max(1, Math.round(3.6 - d * 0.7)));
  }
  return { dx, dz, flad: false, bølger: bølger.filter(Boolean) };
}
