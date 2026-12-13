// ===== Biler i Broekraft: brandbiler, ambulancer og politibiler, man kan køre i =====
// De kører som kampvognene (kampvogn.js), og skyd.js styrer dem: tryk på en bil for at stige ind,
// kør med joysticket eller WASD, og ⬆ tænder og slukker sirenen og blinklysene.
// Brandbilen har en vandkanon på taget, der drejer med kameraet — tryk (eller hold) for at sprøjte (spil.js).
// Ambulancen og politibilen dytter, når man trykker. Næsen peger mod +z ligesom kampvognens.

import * as THREE from "./three.js";
import { Kampvogn } from "./kampvogn.js";
import { BLOKKE, ID } from "./blokke.js";
import { byggDyr } from "./dyr.js";

const KASSE = new THREE.BoxGeometry(1, 1, 1);
export const BILER = {
  brandbil: { navn: "brandbilen", ikon: "🚒", lak: "#d8262a", stribe: "#f4f4f0", lys: ["#3a7bff", "#3a7bff"], vand: true },
  ambulance: { navn: "ambulancen", ikon: "🚑", lak: "#f4f4f0", stribe: "#e0302a", lys: ["#3a7bff", "#ff5a4a"] },
  politi: { navn: "politibilen", ikon: "🚓", lak: "#f4f4f0", stribe: "#2a4ad8", lys: ["#3a7bff", "#e0302a"] },
  kaelk: { navn: "kælken", ikon: "🛷", lak: "#d8262a", stribe: "#ffd23f", lys: [], kælk: true },   // glider ned ad bakken (Frostlandet)
  israket: { navn: "israketten", ikon: "🚀", lak: "#bfe6ff", stribe: "#3a8ae8", lys: [], raket: true },   // flyver: hold ⬆ (Isøerne)
};

// ---------- Israketten: en rund raket af is med en glaskuppel, finner og en flamme bagude ----------
const KEGLE = new THREE.ConeGeometry(0.5, 1, 10), RØR = new THREE.CylinderGeometry(0.5, 0.5, 1, 12), KUPPEL = new THREE.SphereGeometry(0.5, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
function byggRaket(d) {
  const g = new THREE.Group(), lak = [];
  const del = (geo, f, s, p, rx = 0, { lys = false, glas = false } = {}) => {
    const m = new THREE.Mesh(geo, lys ? new THREE.MeshBasicMaterial({ color: f, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
      : new THREE.MeshLambertMaterial({ color: f, transparent: glas, opacity: glas ? 0.45 : 1, emissive: new THREE.Color(f).multiplyScalar(0.12) }));
    m.scale.set(...s); m.position.set(...p); m.rotation.x = rx; g.add(m);
    return m;
  };
  lak.push(del(RØR, d.lak, [1.1, 2.4, 1.1], [0, 0.85, 0], Math.PI / 2).material);                 // kroppen ligger langs z
  del(KEGLE, "#f4fbff", [1.1, 1.1, 1.1], [0, 0.85, 1.75], Math.PI / 2);                             // næsen
  del(RØR, d.stribe, [1.14, 0.22, 1.14], [0, 0.85, 0.6], Math.PI / 2);                              // to blå striber
  del(RØR, d.stribe, [1.14, 0.22, 1.14], [0, 0.85, -0.55], Math.PI / 2);
  del(KUPPEL, "#7fdcff", [0.8, 0.7, 0.9], [0, 1.35, 0.15], 0, { glas: true });                      // glaskuppelen, man sidder under
  for (const [x, y] of [[0.62, 0.85], [-0.62, 0.85], [0, 0.25], [0, 1.45]]) {                     // fire finner bagude
    const f = new THREE.Mesh(KASSE, new THREE.MeshLambertMaterial({ color: d.stribe }));
    f.scale.set(x ? 0.5 : 0.08, x ? 0.08 : 0.5, 0.6); f.position.set(x, y, -1.05); g.add(f);
  }
  del(RØR, "#8aa0b4", [0.7, 0.3, 0.7], [0, 0.85, -1.3], Math.PI / 2);                               // dysen
  const flamme = del(KEGLE, "#ffb02e", [0.55, 1.2, 0.55], [0, 0.85, -1.95], -Math.PI / 2, { lys: true });
  const kerne = del(KEGLE, "#fff4b0", [0.3, 0.7, 0.3], [0, 0.85, -1.7], -Math.PI / 2, { lys: true });
  flamme.visible = kerne.visible = false;
  return { g, tårn: new THREE.Group(), kanon: new THREE.Group(), lak, blink: [], flamme: [flamme, kerne] };
}
const RAKET_B = 0.6, RAKET_H = 1.7;

// ---------- Kælken: en rød trækælk med blanke meder ----------
function byggKælk(d) {
  const g = new THREE.Group(), lak = [];
  const klods = (b, h, l, f, x, y, z) => {
    const m = new THREE.Mesh(KASSE, new THREE.MeshLambertMaterial({ color: f }));
    m.scale.set(b, h, l); m.position.set(x, y, z); g.add(m);
    return m;
  };
  const træ = "#8a5a2a", stål = "#d0d8e0";
  for (const z of [-0.75, -0.3, 0.15, 0.6]) lak.push(klods(1.05, 0.09, 0.36, d.lak, 0, 0.42, z).material);   // brædderne
  for (const s of [-1, 1]) {
    klods(0.08, 0.06, 2.0, d.stribe, s * 0.53, 0.42, -0.08);                       // den gule kant
    for (const z of [-0.75, 0, 0.7]) klods(0.09, 0.3, 0.09, træ, s * 0.45, 0.22, z);   // benene
    klods(0.1, 0.08, 2.1, stål, s * 0.45, 0.04, -0.1);                              // meden
    klods(0.1, 0.32, 0.1, stål, s * 0.45, 0.2, 1.0);                                // der krummer op foran
    klods(0.1, 0.1, 0.3, stål, s * 0.45, 0.38, 0.9);
  }
  klods(1.0, 0.1, 0.12, træ, 0, 0.44, 0.98);                                        // stangen foran
  klods(0.06, 0.06, 0.7, "#f4e2b0", -0.25, 0.46, 1.3); klods(0.06, 0.06, 0.7, "#f4e2b0", 0.25, 0.46, 1.3);   // snoren
  klods(0.56, 0.06, 0.06, "#f4e2b0", 0, 0.46, 1.64);
  return { g, tårn: new THREE.Group(), kanon: new THREE.Group(), lak, blink: [] };
}
// Glider kælken her? Sne, is og alt andet glat — resten (græs, sten, jord …) bremser
const GLIDER = new Set([ID.Sne, ID.Is, ...BLOKKE.flatMap((b, id) => (b?.glat ? [id] : []))]);
const KÆLK_B = 0.5, KÆLK_H = 1.6;                                    // halv bredde og højde (med barnet på)
const tmpK = new THREE.Vector3();
// Hvor er jorden under (x, z)? Den første faste blok fra lidt over y og ned
function jordUnder(verden, x, y, z) {
  const xi = Math.floor(x), zi = Math.floor(z), y0 = Math.floor(y);
  for (let yy = y0 + 2; yy >= y0 - 5; yy--) if (verden.fast[verden.hent(xi, yy, zi)]) return yy + 1;
  return y0 - 5;
}

// En bil af klodser. Svarer { g, tårn, kanon, lak, blink } — blink er blinklysenes materialer
function byggBil(slags) {
  if (BILER[slags].kælk) return byggKælk(BILER[slags]);
  if (BILER[slags].raket) return byggRaket(BILER[slags]);
  const d = BILER[slags], g = new THREE.Group(), lak = [], blink = [];
  const klods = (b, h, l, f, x, y, z, { lys = false, til = g } = {}) => {
    const m = new THREE.Mesh(KASSE, lys ? new THREE.MeshBasicMaterial({ color: f }) : new THREE.MeshLambertMaterial({ color: f }));
    m.scale.set(b, h, l); m.position.set(x, y, z); til.add(m);
    return m;
  };
  const rude = "#9fd8ff", mørk = "#2a2a2a";
  const hjul = zs => { for (const s of [-1, 1]) for (const z of zs) { klods(0.42, 0.78, 0.78, mørk, s * 1.02, 0.39, z); klods(0.44, 0.3, 0.3, "#b8bec6", s * 1.03, 0.39, z); } };
  const blinklys = (x, y, z, f) => { const m = klods(0.36, 0.22, 0.36, f, x, y, z, { lys: true }); blink.push({ m, farve: new THREE.Color(f) }); };
  const tårn = new THREE.Group(), kanon = new THREE.Group();
  if (slags === "brandbil") {
    lak.push(klods(2.1, 1.25, 4.9, d.lak, 0, 1.0, -0.1).material);                 // kassen bagved
    lak.push(klods(2.1, 1.05, 1.5, d.lak, 0, 2.05, 1.6).material);                 // førerhuset
    klods(2.14, 0.2, 4.94, d.stribe, 0, 0.95, -0.1);                               // den hvide stribe
    klods(1.9, 0.55, 0.06, rude, 0, 2.15, 2.36, { lys: true });                    // forruden
    for (const s of [-1, 1]) klods(0.06, 0.45, 0.9, rude, s * 1.06, 2.15, 1.65, { lys: true });
    for (const s of [-1, 1]) klods(0.34, 0.2, 0.08, "#fff3a0", s * 0.7, 0.75, 2.36, { lys: true });   // forlygter
    klods(1.7, 0.25, 0.1, "#b8bec6", 0, 0.5, 2.38);                                // kofanger
    for (const s of [-1, 1]) klods(0.08, 0.08, 3.4, "#d0d6de", s * 0.4, 1.72, -0.5); // stigen på taget
    for (let i = 0; i < 8; i++) klods(0.8, 0.07, 0.07, "#d0d6de", 0, 1.72, -2.1 + i * 0.45);
    for (const s of [-1, 1]) klods(0.12, 0.7, 1.4, "#b8bec6", s * 1.1, 1.15, -1.2);  // slangerullerne
    hjul([-1.7, -0.7, 1.55]);
    blinklys(-0.55, 2.7, 1.95, d.lys[0]); blinklys(0.55, 2.7, 1.95, d.lys[1]);
    // vandkanonen bag på taget: en fod, der drejer, og et mundstykke af messing
    tårn.position.set(0, 1.78, -1.95);
    klods(0.55, 0.3, 0.55, "#8a929c", 0, 0.1, 0, { til: tårn });
    kanon.position.set(0, 0.3, 0.1);
    klods(0.2, 0.2, 1.2, "#d9a520", 0, 0, 0.55, { til: kanon }); klods(0.28, 0.28, 0.18, "#b8860b", 0, 0, 1.2, { til: kanon });
    tårn.add(kanon);
  } else if (slags === "ambulance") {
    lak.push(klods(2.1, 1.9, 3.3, d.lak, 0, 1.35, -0.5).material);                 // den høje kasse
    lak.push(klods(2.0, 1.2, 1.3, d.lak, 0, 1.0, 1.75).material);                  // førerhuset
    klods(2.14, 0.3, 4.6, d.stribe, 0, 0.85, 0.1);
    klods(1.8, 0.5, 0.06, rude, 0, 1.35, 2.42, { lys: true });
    for (const s of [-1, 1]) {                                                      // røde kors på siderne
      klods(0.06, 0.9, 0.3, "#e0302a", s * 1.06, 1.6, -0.5); klods(0.06, 0.3, 0.9, "#e0302a", s * 1.06, 1.6, -0.5);
      klods(0.34, 0.2, 0.08, "#fff3a0", s * 0.7, 0.75, 2.42, { lys: true });
    }
    klods(0.9, 0.3, 0.06, "#e0302a", 0, 1.7, -2.16); klods(0.3, 0.9, 0.06, "#e0302a", 0, 1.7, -2.16);
    hjul([-1.4, 1.5]);
    blinklys(-0.55, 2.4, 0.8, d.lys[0]); blinklys(0.55, 2.4, 0.8, d.lys[1]);
  } else {                                                                          // politibilen: en lav bil med lysbjælke
    lak.push(klods(1.9, 0.75, 4.2, d.lak, 0, 0.75, 0).material);
    lak.push(klods(1.7, 0.65, 2.0, d.lak, 0, 1.45, -0.2).material);
    klods(1.94, 0.25, 4.24, d.stribe, 0, 0.72, 0);
    klods(1.5, 0.45, 0.06, rude, 0, 1.45, 0.82, { lys: true }); klods(1.5, 0.45, 0.06, rude, 0, 1.45, -1.22, { lys: true });
    for (const s of [-1, 1]) {
      klods(0.06, 0.4, 1.6, rude, s * 0.86, 1.45, -0.2, { lys: true });
      klods(0.3, 0.18, 0.08, "#fff3a0", s * 0.62, 0.8, 2.12, { lys: true });
    }
    klods(1.2, 0.12, 0.35, mørk, 0, 1.83, -0.2);
    hjul([-1.3, 1.3]);
    blinklys(-0.35, 1.97, -0.2, d.lys[0]); blinklys(0.35, 1.97, -0.2, d.lys[1]);
  }
  g.add(tårn);
  for (const b of blink) b.m.material.color.setScalar(0.15);                        // slukket, til sirenen tændes
  return { g, tårn, kanon, lak, blink };
}

export class Bil extends Kampvogn {
  constructor(scene, verden, slags) {
    let blink = [], flamme = [];
    super(scene, verden, { farve: BILER[slags].lak, fart: 8.5, model: () => { const m = byggBil(slags); blink = m.blink; flamme = m.flamme || []; return m; } });
    const d = BILER[slags];
    Object.assign(this, { slags, bil: true, navn: d.navn, ikon: d.ikon, vand: !!d.vand, blink, sirene: false, sireneT: 0, blinkT: 0 });
    if (d.kælk) { this.kælk = true; this.hæld = 0; this.model.rotation.order = "YXZ"; }
    if (d.raket) { this.raket = true; this.hæld = 0; this.kraft = false; this.flamme = flamme; this.model.rotation.order = "YXZ"; }
  }
  hop() { return this.kælk ? super.hop(0.7) : false; }                // (⬆ er sirenen — på kælken et lille hop)
  kør(frem, drej, dt, tyngde) {
    if (this.kælk) this.glid(frem, drej, dt, tyngde);
    else if (this.raket) this.flyv(frem, drej, dt, tyngde);
    else super.kør(frem, drej, dt, tyngde);
  }
  // Israketten: ⬆ (kraft) løfter den, frem giver fart, og når man slipper, daler den blødt ned igen og lander
  flyv(frem, drej, dt, tyngde) {
    const v = this.verden, p = this.pos;
    this.yaw -= drej * dt * 1.8;
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    let langs = this.vel.x * fx + this.vel.z * fz;
    if (frem > 0) langs = Math.min(15, langs + frem * 9 * dt);
    else if (frem < 0) langs = Math.max(-4, langs + frem * 9 * dt);
    else langs *= Math.exp(-(this.jord ? 3 : 0.4) * dt);
    if (this.kraft) this.vel.y = Math.min(8, this.vel.y + 22 * dt);        // raketmotoren løfter
    else this.vel.y = Math.max(-5, this.vel.y - tyngde * 0.35 * dt);      // uden motor: den daler stille ned
    if (p.y > v.BY + 6) this.vel.y = Math.min(0, this.vel.y);             // ikke højere end himlen
    this.vel.x = fx * langs; this.vel.z = fz * langs;
    const r = v.bevæg(p, tmpK.copy(this.vel).multiplyScalar(dt), RAKET_B, RAKET_H);
    if (r.jord) this.vel.y = Math.max(0, this.vel.y);
    if (r.loft) this.vel.y = Math.min(0, this.vel.y);
    if (r.væg) { this.vel.x *= 0.4; this.vel.z *= 0.4; }
    this.jord = r.jord;
    const mål = this.jord ? 0 : -Math.atan2(this.vel.y, Math.max(5, Math.abs(langs))) * 0.8;   // næsen peger op, når den stiger
    this.hæld += (mål - this.hæld) * Math.min(1, dt * 5);
  }
  // Kælken: bakken trækker den nedad, sne og is er glat, og den kører, hvor den peger (som på meder).
  // Joysticket styrer til siderne, frem skubber lidt på fladt land, og tilbage bremser.
  glid(frem, drej, dt, tyngde) {
    const v = this.verden, p = this.pos, fart0 = Math.hypot(this.vel.x, this.vel.z);
    this.yaw -= drej * dt * (1.3 + Math.min(1, fart0 * 0.06));
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    let langs = this.vel.x * fx + this.vel.z * fz, tværs = this.vel.x * fz - this.vel.z * fx;
    if (this.jord) {
      const h = (dx, dz) => jordUnder(v, p.x + dx, p.y, p.z + dz);
      const gx = (h(1.5, 0) - h(-1.5, 0)) / 3, gz = (h(0, 1.5) - h(0, -1.5)) / 3;
      const ned = -(gx * fx + gz * fz);                             // hvor meget det går nedad forude (bakken)
      langs += ned * tyngde * 0.6 * dt;
      tværs -= (gx * fz - gz * fx) * tyngde * 0.3 * dt;
      this.hæld += (Math.max(-0.6, Math.min(0.6, Math.atan(ned))) - this.hæld) * Math.min(1, dt * 6);
      const glat = GLIDER.has(v.hent(Math.floor(p.x), Math.floor(p.y - 0.2), Math.floor(p.z)));
      if (frem > 0 && langs < 5) langs += frem * 6 * dt;              // skub selv i gang
      if (frem < 0) langs -= Math.sign(langs) * Math.min(Math.abs(langs), 10 * dt);   // brems med fødderne
      langs *= Math.exp(-(glat ? 0.12 : 1.8) * dt);
      tværs *= Math.exp(-6 * dt);
    }
    langs = Math.max(-4, Math.min(16, langs));
    this.vel.x = fx * langs + fz * tværs; this.vel.z = fz * langs - fx * tværs;
    this.vel.y = Math.max(-30, this.vel.y - tyngde * dt);
    const vyFør = this.vel.y, varPåJord = this.jord;
    const r = v.bevæg(p, tmpK.copy(this.vel).multiplyScalar(dt), KÆLK_B, KÆLK_H);
    if (r.jord) this.vel.y = 0;
    if (r.loft) this.vel.y = Math.min(0, this.vel.y);
    this.jord = r.jord;
    if (r.jord && !varPåJord && vyFør < -2 && this.hæld > 0.05) {     // landet nedad bakken: faldet bliver til fart fremad
      const ekstra = Math.min(5, -vyFør * 0.4);
      this.vel.x += fx * ekstra; this.vel.z += fz * ekstra;
    }
    if (r.væg && this.jord) {                                         // en lille kant: hop over den med fart — ellers bump
      tmpK.copy(p); tmpK.y += 1.05; tmpK.x += fx * 0.4 * Math.sign(langs); tmpK.z += fz * 0.4 * Math.sign(langs);
      if (Math.abs(langs) > 2.5 && !v.kolliderer(tmpK, KÆLK_B, KÆLK_H)) this.vel.y = Math.sqrt(2 * tyngde * 1.35);
      else { this.vel.x *= 0.3; this.vel.z *= 0.3; }
    }
  }
  skiftSirene() {
    this.sirene = !this.sirene; this.sireneT = 0;
    if (!this.sirene) for (const b of this.blink) b.m.material.color.setScalar(0.15);
  }
  // Hvor vandet kommer ud: for enden af vandkanonen, der peger derhen, man kigger
  munding() {
    const r = new THREE.Vector3(Math.sin(this.tårnYaw), 0.1, Math.cos(this.tårnYaw)).normalize();
    const fod = new THREE.Vector3(0, 2.1, -1.95).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw).add(this.pos);
    return { pos: fod.addScaledVector(r, 1.3), retning: r };
  }
  rammer(p, ekstra = 0) {                                            // bilen er lidt længere end en kampvogn
    const dx = p.x - this.pos.x, dz = p.z - this.pos.z, dy = p.y - this.pos.y;
    const langs = dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw), tværs = dx * Math.cos(this.yaw) - dz * Math.sin(this.yaw);
    return Math.abs(langs) < 2.6 + ekstra && Math.abs(tværs) < 1.2 + ekstra && dy > -0.3 - ekstra && dy < 2.8 + ekstra;
  }
  opdater(dt) {
    this.t += dt;
    this.model.position.copy(this.pos);
    this.model.rotation.y = this.yaw;
    if (this.kælk || this.raket) this.model.rotation.x = this.hæld;  // kælken hælder med bakken, raketten med flugten
    if (this.raket) for (const f of this.flamme) { f.visible = this.kraft || Math.hypot(this.vel.x, this.vel.z) > 3; f.scale.y = (this.kraft ? 1.3 : 0.7) * (0.8 + Math.random() * 0.5); }
    this.tårn.rotation.y = this.tårnYaw - this.yaw;
    if (this.sirene && (this.blinkT -= dt) <= 0) {                   // blinklysene skifter
      this.blinkT = 0.22; this.blinkNr = (this.blinkNr || 0) + 1;
      this.blink.forEach((b, i) => b.m.material.color.copy(b.farve).multiplyScalar((i + this.blinkNr) % 2 ? 1.3 : 0.15));
    }
  }
}

// En lille klodsrytter, der sidder på ryggen af dyret: oven på den største klods (kroppen),
// så den ikke ender oppe på halsen af hesten eller giraffen
function byggRytter(krop) {
  const u = krop.userData, ikke = new Set([...u.hoved, ...u.hale, ...u.vinge, ...u.ben]), boks = new THREE.Box3(), b = new THREE.Box3();
  krop.updateMatrixWorld(true);
  let størst = 0;
  if (u.ryg) boks.copy(u.ryg).applyMatrix4(krop.matrixWorld);       // dyr.js husker den største klods på kroppen
  else krop.traverse(m => {
    if (!m.isMesh) return;
    for (let p = m; p && p !== krop; p = p.parent) if (ikke.has(p)) return;
    const s = b.setFromObject(m).getSize(new THREE.Vector3()), rum = s.x * s.y * s.z;
    if (rum > størst) { størst = rum; boks.copy(b); }
  });
  if (boks.isEmpty()) boks.setFromObject(krop);
  const r = new THREE.Group();
  const klods = (b, h, l, f, x, y, z, til = r) => {
    const m = new THREE.Mesh(KASSE, new THREE.MeshLambertMaterial({ color: f }));
    m.scale.set(b, h, l); m.position.set(x, y, z); til.add(m);
    return m;
  };
  const bred = Math.min(0.5, (boks.max.x - boks.min.x) / 2 + 0.06);
  for (const s of [-1, 1]) { klods(0.16, 0.18, 0.4, "#2a4ad8", s * 0.13, 0.08, 0.12); klods(0.14, 0.4, 0.16, "#2a4ad8", s * bred, -0.12, 0.26); }  // benene på hver side
  klods(0.42, 0.44, 0.24, "#3a9bff", 0, 0.38, 0);                                    // trøjen
  const hoved = new THREE.Group(); hoved.position.set(0, 0.8, 0); r.add(hoved);
  klods(0.38, 0.38, 0.38, "#f1c28d", 0, 0, 0, hoved);                                // hovedet
  klods(0.4, 0.12, 0.4, "#7a4a22", 0, 0.19, -0.01, hoved); klods(0.4, 0.2, 0.08, "#7a4a22", 0, 0.08, -0.17, hoved);   // håret
  for (const s of [-1, 1]) klods(0.07, 0.07, 0.02, "#222", s * 0.09, 0.03, 0.19, hoved);   // øjnene
  const arme = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * 0.27, 0.56, 0); klods(0.13, 0.36, 0.13, "#3a9bff", 0, -0.14, 0.06, a); a.rotation.x = -0.9; r.add(a); return a; });
  r.position.set(0, boks.max.y - 0.04, (boks.min.z + boks.max.z) / 2 - 0.05);
  Object.assign(r.userData, { hoved, arme, y: r.position.y });
  return r;
}

// ---------- Dyr, man kan ride på (ride: true i dyr.js) ----------
// Dyret kører som en bil, men benene går, halen logrer, og vingerne basker, når det hopper (⬆).
// Dyr med vinger (dragen, føniksen, pegasusser …) kan flyve: hold ⬆ for at baske opad, slip for at svæve ned.
// Små dyr bliver lidt større, mens man rider, så man kan sidde på dem.
export class Ridedyr extends Kampvogn {
  constructor(scene, verden, def) {
    let krop = null;
    super(scene, verden, { fart: 7.5, model: () => {
      const g = new THREE.Group();
      krop = byggDyr(def);
      const h = new THREE.Box3().setFromObject(krop).getSize(new THREE.Vector3()).y;
      if (h < 1.3) krop.scale.multiplyScalar(1.3 / h);
      g.add(krop, byggRytter(krop));
      return { g, tårn: new THREE.Group(), kanon: new THREE.Group(), lak: [] };
    } });
    Object.assign(this, { dyrDef: def, krop, navn: def.navn, fase: 0, rytter: this.model.children[1], vinger: krop.userData.vinge.length > 0, bask: 0 });
  }
  // ⬆: hop — og har dyret vinger, basker det sig højere op, så længe man holder knappen
  hop(styrke = 1) {
    if (!this.vinger || this.jord) return super.hop(styrke);
    if (this.t - this.bask < 0.28 || this.pos.y > this.verden.BY + 8) return false;
    this.bask = this.t; this.vel.y = Math.max(this.vel.y, 7);
    return true;
  }
  kør(frem, drej, dt, tyngde) {
    super.kør(frem, drej, dt, tyngde);
    if (this.vinger && this.vel.y < -3) this.vel.y = -3;              // vingerne bremser faldet: den svæver ned
  }
  rammer(p, ekstra = 0) {
    const dx = p.x - this.pos.x, dz = p.z - this.pos.z, dy = p.y - this.pos.y;
    return Math.hypot(dx, dz) < 1.3 + ekstra && dy > -0.3 - ekstra && dy < 2.4 + ekstra;
  }
  opdater(dt) {
    this.t += dt;
    const u = this.krop.userData, fart = Math.hypot(this.vel.x, this.vel.z), luft = !this.jord;
    this.fase += fart * dt * 2.2;
    for (const b of u.ben) b.rotation.x = Math.sin(this.fase + b.userData.fase) * 0.8 * Math.min(1, fart / 3);
    for (const h of u.hale) h.rotation.y = Math.sin(this.t * 6) * 0.35;
    for (const v of u.vinge) v.rotation.z = v.userData.side * ((luft ? Math.sin(this.t * 18) * 0.7 : Math.sin(this.t * 3) * 0.1) - 0.1);
    for (const m of u.regnbue) m.color.setHSL((this.t * 0.2) % 1, 0.75, 0.72);
    for (const hd of u.hoved) hd.rotation.x = Math.sin(this.t * 2) * 0.05 + (fart > 0.5 ? Math.sin(this.fase * 2) * 0.06 : 0);
    const ry = this.rytter.userData;                                  // rytteren hopper med og vinker i luften
    this.rytter.position.y = ry.y + (fart > 0.5 && this.jord ? Math.abs(Math.sin(this.fase + 0.6)) * 0.06 : 0);
    ry.hoved.rotation.y = Math.sin(this.t * 0.7) * 0.25;
    ry.arme.forEach((a, i) => { a.rotation.x = luft ? -2.6 + Math.sin(this.t * 14 + i * 3) * 0.3 : -0.9 + Math.sin(this.fase + i) * 0.1; });
    this.model.position.copy(this.pos);
    if (fart > 0.5 && this.jord) this.model.position.y += Math.abs(Math.sin(this.fase)) * 0.12;   // lidt galop
    this.model.rotation.y = this.yaw;
  }
}
