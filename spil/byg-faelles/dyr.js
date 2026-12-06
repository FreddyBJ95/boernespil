// ===== Dyrene fra Broekraft, lånt til byggespillene =====
// Selve dyrene (ko, gris, får, høne, and …) bygges af Broekraft (spil/broekraft/dyr.js), så de ser ens ud overalt.
// Her får de bare en lille krop omkring sig, der kan gå, logre, baske og hoppe.
import * as THREE from "./three.js";
import { DYR, byggDyr } from "../broekraft/dyr.js";
import * as Lyd from "../broekraft/lyd.js";

export const dyrDef = id => DYR.find(d => d.id === id);

// skala: 1 = Broekraft-størrelse (en ko er lidt over én blok lang)
export function lavDyr(id, skala = 0.6) {
  const def = dyrDef(id);
  const model = byggDyr(def);
  const krop = new THREE.Group();
  krop.add(model);
  krop.scale.setScalar(skala);
  model.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const u = model.userData;
  let fase = Math.random() * 6, t = Math.random() * 6, hopTid = 0;
  return {
    id, def, krop, model,
    // fart = hvor hurtigt dyret går (blokke pr. sekund), basker = vingerne slår
    animer(dt, fart = 0, basker = false) {
      t += dt; fase += fart * dt * 9;
      for (const b of u.ben) b.rotation.x = Math.sin(fase + (b.userData.fase || 0)) * 0.7 * Math.min(1, fart * 2);
      for (const w of u.vinge) w.rotation.z = (w.userData.side || 1) * ((basker ? Math.sin(t * 20) * 0.7 : Math.sin(t * 3) * 0.1) - 0.1);
      for (const h of u.hale) h.rotation.y = Math.sin(t * 6) * 0.35;
      for (const h of u.hoved) { h.rotation.y = Math.sin(t * 0.7) * 0.35; h.rotation.x = Math.sin(t * 2) * 0.05; }
      for (const m of u.regnbue) m.color.setHSL((t * 0.2) % 1, 0.75, 0.72);
      for (const f of u.flamme) f.visible = false;
      // et lille hop, når dyret bliver trykket på eller er glad
      hopTid = Math.max(0, hopTid - dt);
      const h = Math.sin(hopTid / 0.5 * Math.PI);
      model.position.y = h * 0.25 / skala;
      model.scale.set(1 + h * 0.12, 1 - h * 0.08, 1 + h * 0.12).multiplyScalar(def.skala || 1);
    },
    hop() { hopTid = 0.5; },
    sig(afstand = 0) { Lyd.dyrLyd(def.lyd, afstand); },
  };
}
