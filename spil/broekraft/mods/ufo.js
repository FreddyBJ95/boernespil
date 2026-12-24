// ===== Mod: Ufoer =====
// Flyvende tallerkener svæver ind over verdenen. De skyder grønne stråler efter en — og de suger dyrene op!
// Skyd dem ned med bue, laser eller gevær (eller få en titan til det), så taber de stjerner.
// Redder man et dyr, før det er oppe i ufoen, falder det blødt ned igen.
import * as THREE from "../three.js";
import { Væsner } from "./vaesner.js";

export function start(api) {
  const { cfg, dagNat, sp, Lyd, besked, partikel } = api;
  if (cfg.undervand || cfg.id === "huler") return null;
  const flok = Væsner.til(api), GRØN = new THREE.Color("#6aff4a");
  flok.regel({ id: "ufo", maks: 2, hver: 40, hvornår: () => flok.alle.filter(v => v.art.id === "ufo").length < (dagNat.nat ? 2 : 1), typer: () => ["ufo"] });
  let sagt = false;
  return {
    opdater(dt) {
      for (const u of flok.alle) {
        if (u.art.id !== "ufo") continue;
        if (!sagt) { sagt = true; Lyd.modLyd("tryl", 8); besked("🛸 En ufo! Den suger dyrene op — skyd den ned", 4000); }
        // sugestrålen: det nærmeste dyr under ufoen løftes op
        let offer = u.offer && api.dyr.includes(u.offer) ? u.offer : null;
        if (!offer) for (const d of api.dyr) if (Math.hypot(d.pos.x - u.pos.x, d.pos.z - u.pos.z) < 5 && d.pos.y < u.pos.y) { offer = d; break; }
        u.offer = offer;
        if (!offer) continue;
        offer.pos.x += (u.pos.x - offer.pos.x) * Math.min(1, dt * 2); offer.pos.z += (u.pos.z - offer.pos.z) * Math.min(1, dt * 2);
        offer.pos.y += dt * 3.2; if (offer.vel) offer.vel.set(0, 0, 0);
        if (Math.random() < dt * 30) partikel(offer.pos.x + (Math.random() - 0.5), offer.pos.y + Math.random() * (u.pos.y - offer.pos.y), offer.pos.z + (Math.random() - 0.5), GRØN, 0, 2, 0, 0.5, 0, 0.9);
        if (offer.pos.y > u.pos.y - 0.6) {
          api.fjernDyr(offer); u.offer = null; Lyd.modLyd("glug", u.pos.distanceTo(sp.pos));
          if (u.pos.distanceTo(sp.pos) < 30) besked(`🛸 Ufoen tog en ${offer.def?.navn?.toLowerCase() || "ko"}!`, 2500);
        }
      }
    },
    monsterVæk(v) { if (v.art.id === "ufo") { Lyd.modLyd("sejr"); besked("🛸 Ufoen styrtede ned!", 2500); } },
  };
}
