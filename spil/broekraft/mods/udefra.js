// ===== Kameraet udefra: se sig selv bagfra eller forfra =====
// Flere mods bruger det samme kamera (Se dig selv, Byg din egen titan og Ridedragen): Udefra.til(api) giver det.
//  tilstand: 0 = som altid (man ser ud af sine egne øjne) · 1 = bagfra · 2 = forfra (som en selfie)
//  figur:    den model, man ser — ellers en lille Broekraft-figur. { model, skala, flyver } sættes af titanen og dragen
import * as THREE from "../three.js";
import { byggDyr } from "../dyr.js";
import { menneske } from "./vaesner.js";

const PI = Math.PI, NAVNE = ["👁 Egne øjne", "👁 Bagfra", "👁 Forfra"];
const BARN = { dele: menneske({ hud: "#f0b890", tøj: "#2a9ad8", bukser: "#3a3a8a", frem: false, arm: 4,
  hoved: [{ s: [8.3, 3, 8.3], p: [0, 31, 0], f: "#6a421a" }, { s: [8.3, 4, 2], p: [0, 28, -3.2], f: "#6a421a" },
    { s: [1.6, 1.6, 0.4], p: [-2, 28.6, 4.1], f: "#ffffff" }, { s: [1.6, 1.6, 0.4], p: [2, 28.6, 4.1], f: "#ffffff" },
    { s: [0.8, 0.8, 0.5], p: [-1.8, 28.4, 4.2], f: "#16121c" }, { s: [0.8, 0.8, 0.5], p: [2.2, 28.4, 4.2], f: "#16121c" }, { s: [3, 0.8, 0.4], p: [0, 25.8, 4.1], f: "#a03a3a" }],
  ekstra: [{ s: [8.2, 2, 4.2], p: [0, 13, 0], f: "#ffd23f" }] }) };

export class Udefra {
  static til(api) {
    if (!api.udefra) { api.udefra = new Udefra(api); api.kerne.aktive.push(api.udefra); }
    return api.udefra;
  }
  constructor(api) {
    this.api = api; this.id = "udefra"; this.tilstand = 0; this.figur = null; this.ejer = null;   // ejer: "titan" eller "drage" — kun én ad gangen this.afst = 0; this.fase = 0;
    this.barn = byggDyr(BARN); this.barn.visible = false; api.scene.add(this.barn);
    this.vist = this.barn;
  }
  // Knappen øverst til højre: skifter mellem egne øjne, bagfra og forfra
  knap() {
    if (this.el) return;
    const el = this.el = document.createElement("button");
    el.id = "udefraKnap"; el.className = "mc lille"; el.textContent = "👁"; el.setAttribute("aria-label", "Se dig selv udefra");
    el.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); this.api.Lyd.klik?.(); this.sæt((this.tilstand + 1) % 3); this.api.besked(NAVNE[this.tilstand], 1200); });
    document.body.appendChild(el);
    const stil = document.createElement("style");
    stil.textContent = `#udefraKnap { position: fixed; top: 10px; right: 10px; z-index: 6; min-width: 0; font-size: 24px; }
      body:not(.i-gang) #udefraKnap, .foto #udefraKnap { display: none; }`;
    document.head.appendChild(stil);
  }
  sæt(n) { this.tilstand = n; this.gemTil?.(n); }
  // Skift den figur, man ser (null = den lille Broekraft-figur igen)
  sætFigur(f) {
    if (this.figur?.model) { this.api.scene.remove(this.figur.model); this.figur.model.traverse(c => c.material?.dispose?.()); }
    this.figur = f; this.barn.visible = false;
    if (f?.model) { f.model.visible = false; this.api.scene.add(f.model); }
    this.vist = f?.model || this.barn;
  }
  // Rækkevidden skal række fra kameraet og hen forbi én selv
  opdater() {
    if (this.api.kører()) { this.vist.visible = false; this.afst = 0; return; }   // i toget, ballonen eller kampvognen passer spillet selv kameraet
    if (this.tilstand) this.api.kraft.række += this.afst;
  }
  // Kernen spørger hvert billede: skal kameraet flyttes ud? (true = ja, og hånden skjules)
  kamera(dt) {
    const { kamera, sp, verden } = this.api, m = this.vist;
    if (!this.tilstand || !this.api.iGang()) { m.visible = false; this.afst = 0; return false; }
    const k = this.figur?.skala || 1, bag = this.tilstand === 1 ? 1 : -1;
    const cp = Math.cos(sp.pitch), fx = -Math.sin(sp.yaw) * cp, fy = Math.sin(sp.pitch), fz = -Math.cos(sp.yaw) * cp, øje = kamera.position;
    // gå baglæns fra øjnene, til der er en væg i vejen
    const maks = 3.2 + k * 2.4;
    let afst = maks;
    for (let d = 1; d <= maks; d += 0.5) if (verden.erFast(Math.floor(øje.x - fx * d * bag), Math.floor(øje.y + 0.3 - fy * d * bag), Math.floor(øje.z - fz * d * bag))) { afst = Math.max(0.8, d - 0.6); break; }
    this.afst += (afst - this.afst) * Math.min(1, dt * 10);
    kamera.position.set(øje.x - fx * this.afst * bag, øje.y + 0.3 - fy * this.afst * bag, øje.z - fz * this.afst * bag);
    if (bag < 0) kamera.rotation.set(-sp.pitch, sp.yaw + PI, 0);
    // figuren står, hvor man selv står, og går med benene
    const fart = Math.hypot(sp.vel.x, sp.vel.z), u = m.userData, gang = Math.min(1, fart / 3) * (sp.jord || this.figur?.flyver ? 1 : 0.3);
    this.fase += fart * dt * (k > 2 ? 1.2 : 3.5);
    for (const b of u.ben || []) b.rotation.x = Math.sin(this.fase + b.userData.fase) * 0.7 * gang;
    for (const s of u.skulder || []) s.rotation.x = Math.sin(this.fase + s.userData.fase) * 0.6 * gang - (this.slår || 0) * 1.5;
    for (const w of u.vinge || []) w.rotation.z = w.userData.side * (Math.sin(performance.now() / 90) * 0.6 - 0.1);
    for (const h of u.hoved || []) h.rotation.x = -sp.pitch * 0.6;
    this.slår = Math.max(0, (this.slår || 0) - dt * 3);
    m.visible = true; m.scale.setScalar(k);
    m.position.set(sp.pos.x, sp.pos.y + (this.figur?.løft || 0), sp.pos.z); m.rotation.set(0, sp.yaw + PI, 0);
    return true;
  }
}
