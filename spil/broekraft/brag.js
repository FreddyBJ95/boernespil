// ===== Livlige brag i Broekraft =====
// Alle sprængninger (TNT, atomtønder, atombomber, missiler, kanonkugler, bazooka og atomkasteren) får det samme show
// oven i gnisterne og røgen fra spil.js: en ildkugle, der pustes op og falmer fra gul til rød, en hvid kerne,
// en trykbølge hen over jorden, mørke røgskyer, der vælter op — og et orange lysglimt, der lyser blokkene og
// vandet op omkring braget (kun i den nye grafik, se bragLys i grafik.js).
// Det koster næsten ingenting: to kugler og en ring, der deles af alle brag, og højst 8 brag ad gangen.

import * as THREE from "./three.js";

const KUGLE = new THREE.IcosahedronGeometry(1, 1);                 // lidt kantet, så den passer til klodserne
const KLUMP = new THREE.BoxGeometry(1.4, 1.4, 1.4);                 // røgen er store, bløde klodser
const RING = new THREE.RingGeometry(0.7, 1, 40).rotateX(-Math.PI / 2);
const HVID = new THREE.Color("#fff8e0"), GUL = new THREE.Color("#ffd040"), ORANGE = new THREE.Color("#ff6a14"), RØD = new THREE.Color("#7a1808");
const RØG = [new THREE.Color("#5a5652"), new THREE.Color("#7a746c"), new THREE.Color("#3e3a36")];
const ud = t => 1 - (1 - t) * (1 - t) * (1 - t);                   // hurtigt i starten, blødt til sidst

export class Brag {
  // scene: hvor bragene vises · U: de fælles shader-værdier i den nye grafik (null i den gamle)
  constructor(scene, U) {
    this.scene = scene; this.U = U;
    this.aktive = [];
    this.lys = 0;                                                    // lysglimtets styrke lige nu
  }

  // Et nyt brag i (x, y, z) med radius R (TNT ≈ 3, atombomber 5–13 — de store brænder længere)
  start(x, y, z, R = 3.3) {
    if (this.aktive.length >= 8) this.fjern(this.aktive.shift());
    const stor = R >= 5, mat = (farve, plus = true) => new THREE.MeshBasicMaterial({
      color: farve.clone(), transparent: true, depthWrite: false, fog: false, blending: plus ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const del = (geo, m, py = y) => { const d = new THREE.Mesh(geo, m); d.position.set(x, py, z); d.scale.setScalar(0.01); d.frustumCulled = false; this.scene.add(d); return d; };
    const b = {
      R, t: 0, ild: stor ? 1.2 : 0.6, slut: stor ? 6 : 2.8,
      ildkugle: del(KUGLE, mat(GUL)), kerne: del(KUGLE, mat(HVID)), bølge: del(RING, mat(HVID, false), y - 0.42),
      røg: [],
    };
    // røgskyer, der vælter op fra braget (lidt forskudt, så det ser ud som en stor, klumpet sky) — de store brag har svampeskyen
    const n = stor ? 0 : 5;
    for (let i = 0; i < n; i++) {
      const v = Math.random() * Math.PI * 2, r = Math.random() * R * 0.45;
      const m = mat(RØG[i % RØG.length], false);
      m.opacity = 0;
      const s = del(KLUMP, m, y + Math.random() * R * 0.3);
      s.position.x += Math.cos(v) * r; s.position.z += Math.sin(v) * r;
      s.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      b.røg.push({ s, vy: 1.6 * (0.6 + Math.random() * 0.8), str: R * (0.3 + Math.random() * 0.25), fra: 0.15 + Math.random() * 0.25 });
    }
    this.aktive.push(b);
    // lysglimtet: hvidgult til at starte med, så orange — det når et godt stykke ud omkring braget
    if (this.U) {
      this.U.uBrag.value.set(x, y + 0.6, z, 0);
      this.U.uBragFarve.value.w = 1 / (R * R * (stor ? 2.2 : 1.4));
    }
    this.lys = Math.max(this.lys, stor ? 5 : 2.6);
  }

  // Hvert billede: puster ildkuglen op, sender trykbølgen ud og røgen op, og lader lyset falme
  opdater(dt) {
    for (let i = this.aktive.length - 1; i >= 0; i--) {
      const b = this.aktive[i], R = b.R;
      b.t += dt;
      const u = Math.min(1, b.t / b.ild);
      b.ildkugle.scale.setScalar(R * (0.3 + 0.95 * ud(Math.min(1, u * 1.3))));
      b.ildkugle.material.color.copy(u < 0.4 ? GUL.clone().lerp(ORANGE, u / 0.4) : ORANGE.clone().lerp(RØD, (u - 0.4) / 0.6));
      b.ildkugle.material.opacity = Math.max(0, 1 - u * u);
      b.ildkugle.visible = u < 1;
      b.kerne.scale.setScalar(R * (0.2 + 0.45 * ud(Math.min(1, u * 2.5))));
      b.kerne.material.opacity = Math.max(0, 1 - u * 2.4);
      b.kerne.visible = u < 0.42;
      const w = Math.min(1, b.t / (b.ild * 1.1));
      b.bølge.scale.setScalar(R * (0.5 + 3.6 * ud(w)));
      b.bølge.material.opacity = 0.65 * (1 - w);
      b.bølge.visible = w < 1;
      for (const r of b.røg) {                                      // røgen kommer, når ilden falmer, og stiger og breder sig
        const k = Math.max(0, (b.t - r.fra) / (b.slut - r.fra));
        r.s.position.y += r.vy * dt * (1 - k * 0.6);
        r.s.scale.setScalar(r.str * (0.5 + 0.9 * ud(Math.min(1, k * 1.5))));
        r.s.material.opacity = k <= 0 ? 0 : Math.min(0.78, k * 6) * (1 - k);
      }
      if (b.t >= b.slut) { this.fjern(b); this.aktive.splice(i, 1); }
    }
    if (this.U) {
      this.lys = this.lys < 0.03 ? 0 : this.lys * Math.exp(-dt * 4.5);
      const f = this.U.uBragFarve.value, k = Math.min(1, this.lys / 2.6);
      f.x = 1; f.y = 0.45 + 0.4 * k; f.z = 0.18 + 0.4 * k;            // fra hvidgult til orange
      this.U.uBrag.value.w = this.lys;
    }
  }

  fjern(b) {
    for (const d of [b.ildkugle, b.kerne, b.bølge, ...b.røg.map(r => r.s)]) { this.scene.remove(d); d.material.dispose(); }
  }
}
