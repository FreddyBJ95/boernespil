// ===== Mod: Laserøjne =====
// Laserbrillerne skyder to røde stråler fra øjnene, der hvor man trykker. Monstre får et ordentligt rap,
// og en blok, strålen rammer, brænder væk. Strålen når langt — helt op til 40 blokke.
import { Væsner, stråle } from "./vaesner.js";

export const værktøj = {
  laserbriller: { navn: "Laserbriller", hold: 0.4,
    tegn(set) {
      for (let x = 1; x <= 14; x++) set(x, 6, "#16121c");
      for (const x0 of [2, 9]) for (let x = x0; x < x0 + 5; x++) for (let y = 6; y <= 10; y++) set(x, y, x === x0 || x === x0 + 4 || y === 10 ? "#16121c" : y === 7 ? "#ff8a8a" : "#ff2a2a");
      set(7, 7, "#16121c"); set(8, 7, "#16121c");
    },
    byg(B, d) {
      for (const x of [-0.3, 0.3]) { B.kasse(0.46, 0.3, 0.08, "plast", "#16121c", [x, 0, 0], 0.04); B.kasse(0.36, 0.2, 0.1, "lys", "#ff2a2a", [x, 0, 0.01], 0.03); }
      B.kasse(0.2, 0.06, 0.06, "plast", "#16121c", [0, 0.05, 0], 0.02);
      d.model.rotation.set(0.1, 0.5, 0.1);
    } },
};

export function start(api) {
  const { sp, kamera, BLOKKE, Lyd, stykker, atlas } = api;
  const flok = Væsner.til(api);
  let kølT = 0;
  api.givEnGang("v:laserbriller");
  return {
    opdater(dt) { kølT -= dt; if (api.valgtTing().v === "laserbriller") api.kraft.række += 34; },
    tryk({ ray, hit, valgt }) {
      if (valgt.v !== "laserbriller") return false;
      if (kølT > 0) return true;
      kølT = 0.22;
      const ramt = flok.ramt(ray, 40), afst = Math.min(ramt?.afst ?? 40, hit?.t ?? 40);
      const til = ray.ray.origin.clone().addScaledVector(ray.ray.direction, afst);
      stråle(api, { x: sp.pos.x, y: kamera.position.y - 0.12, z: sp.pos.z }, til); Lyd.modLyd("zap");
      if (ramt && ramt.afst <= afst + 0.1) flok.skad(ramt.v, 6, sp.pos, 6);
      else if (hit && !BLOKKE[hit.id].uknuselig && !BLOKKE[hit.id].væske) { stykker(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5, atlas.farve(hit.id), 10, 4); api.sæt(hit.x, hit.y, hit.z, 0); api.kerne.kald("knust", hit); }
      return true;
    },
  };
}
