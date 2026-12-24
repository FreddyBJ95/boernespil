// ===== Mod: Vokse- og krympestråle =====
// To stråler: den grønne får det, man rammer, til at vokse — den lilla får det til at krympe.
// Det virker på dyrene, monstrene, kæledyrene og titanerne. En kæmpeko? En bitte lille zombie? Bare tryk flere gange.
import * as THREE from "../three.js";
import { Væsner, stråle } from "./vaesner.js";

const pistol = (farve, navn, tegnPil) => ({ navn, hold: 0.6,
  tegn(set) {
    for (let x = 3; x <= 11; x++) for (let y = 6; y <= 8; y++) set(x, y, y === 6 ? "#e8ecf0" : "#9aa3ad");
    for (let y = 9; y <= 12; y++) { set(4, y, "#5a5a62"); set(5, y, "#5a5a62"); }
    for (const [x, y] of [[12, 6], [12, 7], [12, 8], [13, 7]]) set(x, y, farve);
    tegnPil(set, farve);
  },
  byg(B, d) {
    B.stang(0.1, 0.12, 0.8, "metal", "#9aa3ad", [0, 0, -0.1], undefined, 12).rotation.x = Math.PI / 2;
    B.kasse(0.12, 0.34, 0.14, "plast", "#5a5a62", [0, -0.2, 0.2], 0.03);
    B.kugle(0.13, "lys", farve, [0, 0, -0.55]); B.ring(0.17, 0.03, "metal", farve, [0, 0, -0.3]);
    d.model.rotation.set(0, 0.3, 0);
  } });
export const værktøj = {
  voksestråle: pistol("#5aff5a", "Voksestråle", (set, f) => { for (const [x, y] of [[7, 1], [6, 2], [7, 2], [8, 2], [5, 3], [7, 3], [9, 3], [7, 4]]) set(x, y, f); }),
  krympestråle: pistol("#c86bff", "Krympestråle", (set, f) => { for (const [x, y] of [[7, 4], [6, 3], [7, 3], [8, 3], [5, 2], [7, 2], [9, 2], [7, 1]]) set(x, y, f); }),
};

export function start(api) {
  const { sp, kamera, Lyd, partikel, tilSkærm, E } = api;
  const flok = Væsner.til(api);
  api.givEnGang("v:voksestråle"); api.givEnGang("v:krympestråle");
  // Find det dyr, strålen rammer først
  function dyrRamt(ray, maks) {
    let bedst = null;
    for (const d of api.dyr) { const h = ray.intersectObject(d.model, true)[0]; if (h && h.distance < maks && (!bedst || h.distance < bedst.afst)) bedst = { d, afst: h.distance }; }
    return bedst;
  }
  return {
    opdater() { const v = api.valgtTing().v; if (v === "voksestråle" || v === "krympestråle") api.kraft.række += 20; },
    tryk({ ray, hit, valgt }) {
      if (valgt.v !== "voksestråle" && valgt.v !== "krympestråle") return false;
      const vokse = valgt.v === "voksestråle", f = vokse ? 1.5 : 1 / 1.5, farve = vokse ? "#5aff5a" : "#c86bff", maks = Math.min(26, hit?.t ?? 26);
      const væsen = flok.ramt(ray, maks, () => true), d = dyrRamt(ray, maks);
      const afst = Math.min(væsen?.afst ?? maks, d?.afst ?? maks), til = ray.ray.origin.clone().addScaledVector(ray.ray.direction, afst);
      stråle(api, { x: sp.pos.x, y: kamera.position.y - 0.3, z: sp.pos.z }, til, farve); Lyd.modLyd("tryl");
      let pos = null, h = 1;
      if (væsen && (!d || væsen.afst <= d.afst)) {
        const v = væsen.v, nu = v.skala ?? (v.art.skala || 1), ny = Math.max(0.25, Math.min(8, nu * f)), k = ny / nu;
        v.skala = ny; v.b = Math.min(2, v.b * k); v.h *= k; v.maksLiv = Math.max(1, Math.round(v.maksLiv * k)); v.liv = Math.max(1, Math.round(v.liv * k));
        pos = v.pos; h = v.h;
      } else if (d) {
        d.d.modSkala = Math.max(0.2, Math.min(8, (d.d.modSkala || 1) * f)); pos = d.d.pos; h = d.d.h;
        d.d.klapTid = 0.5;                                          // et lille hop af forskrækkelse
      }
      if (!pos) return true;
      const c = new THREE.Color(farve), s = tilSkærm(pos, h);
      for (let i = 0; i < 16; i++) partikel(pos.x + (Math.random() - 0.5), pos.y + Math.random() * h, pos.z + (Math.random() - 0.5), c, (Math.random() - 0.5) * 2, vokse ? 2 : -1, (Math.random() - 0.5) * 2, 0.7, 0, 1);
      E.tekstPop(s.x, s.y, vokse ? "⬆" : "⬇", { s: 36 });
      return true;
    },
  };
}
