// ===== Mod: Superkræfter =====
// To handsker med superkræfter:
//  Lynhandsken  et lyn slår ned, der hvor man trykker — monstre tæt på bliver ramt hårdt
//  Ishandsken   alle monstre foran en fryser til is i fem sekunder, og vand, man rammer, bliver til is
import * as THREE from "../three.js";
import { Væsner, lynNed } from "./vaesner.js";

const handske = (navn, farve, lys) => ({ navn, hold: 0.45,
  tegn(set) {
    for (let x = 4; x <= 11; x++) for (let y = 5; y <= 12; y++) set(x, y, x === 4 || y === 12 ? "#16121c" : farve);
    for (const x of [5, 7, 9, 11]) for (let y = 2; y <= 4; y++) set(x, y, farve);
    for (let y = 7; y <= 9; y++) { set(2, y, farve); set(3, y, farve); }
    for (const [x, y] of [[7, 7], [8, 8], [7, 9], [8, 10]]) set(x, y, lys);
  },
  byg(B, d) {
    B.kasse(0.5, 0.56, 0.3, "plast", farve, [0, 0, 0], 0.1); B.kasse(0.52, 0.16, 0.32, "plast", "#16121c", [0, -0.34, 0], 0.06);
    for (const x of [-0.17, 0, 0.17]) B.kasse(0.13, 0.3, 0.2, "plast", farve, [x, 0.38, 0], 0.05);
    B.kugle(0.12, "lys", lys, [0, 0, 0.17]); B.glorie(0.5, lys, [0, 0, 0.2]);
    d.model.rotation.set(-0.3, 0.3, 0.1);
  } });
export const værktøj = { lynhandske: handske("Lynhandske", "#f0c020", "#ffffff"), ishandske: handske("Ishandske", "#5ab8f0", "#e4f8ff") };

export function start(api) {
  const { sp, verden, ID, BLOKKE, Lyd, partikel } = api;
  const flok = Væsner.til(api), IS = new THREE.Color("#c8f0ff");
  let kølT = 0;
  api.givEnGang("v:lynhandske"); api.givEnGang("v:ishandske");
  return {
    opdater(dt) { kølT -= dt; const v = api.valgtTing().v; if (v === "lynhandske" || v === "ishandske") api.kraft.række += 26; },
    tryk({ ray, valgt }) {
      if (valgt.v !== "lynhandske" && valgt.v !== "ishandske") return false;
      if (kølT > 0) return true;
      api.sving(1);
      const o = ray.ray.origin, d = ray.ray.direction;
      if (valgt.v === "lynhandske") {
        kølT = 0.6;
        const ramt = flok.ramt(ray, 32), hit = verden.stråle(o, d, 32, false);
        const t = Math.min(ramt?.afst ?? 32, hit?.t ?? 32), p = o.clone().addScaledVector(d, t);
        lynNed(api, p.x, ramt && ramt.afst <= t ? ramt.v.pos.y : p.y, p.z, 14, 3.5);
        return true;
      }
      kølT = 1.2; Lyd.modLyd("sus");
      // en kegle af is foran en
      for (let i = 0; i < 40; i++) { const s = 6 + Math.random() * 8; partikel(o.x + d.x, o.y - 0.3 + d.y, o.z + d.z, IS, d.x * s + (Math.random() - 0.5) * 4, d.y * s + (Math.random() - 0.5) * 3, d.z * s + (Math.random() - 0.5) * 4, 0.9, 0.1, 1.2); }
      let n = 0;
      for (const v of flok.fjender) {
        const dx = v.pos.x - sp.pos.x, dz = v.pos.z - sp.pos.z, afst = Math.hypot(dx, dz);
        if (afst < 14 && (dx * d.x + dz * d.z) / (afst || 1) > 0.5) { v.frossen = 5; v.rød = 0; n++; for (let k = 0; k < 8; k++) partikel(v.pos.x, v.pos.y + Math.random() * v.h, v.pos.z, IS, (Math.random() - 0.5), 1, (Math.random() - 0.5), 1.2, 0, 1.2); }
      }
      const vand = verden.stråle(o, d, 14, true);
      if (vand && BLOKKE[vand.id].væske === "vand") for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
        if (Math.hypot(dx, dz) < 2.5 && BLOKKE[verden.hent(vand.x + dx, vand.y, vand.z + dz)]?.væske === "vand") api.sæt(vand.x + dx, vand.y, vand.z + dz, ID.Is);
      }
      if (n) api.besked(`🧊 ${n} ${n === 1 ? "monster" : "monstre"} frøs til is!`, 1800);
      return true;
    },
  };
}
