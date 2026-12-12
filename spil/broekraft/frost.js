// ===== Frostlandet: nordlyskrystallerne, isslottet, slæden, yetien, isstaven og glimtene i luften =====
// Ude i Frostlandet ligger seks nordlyskrystaller (uendelig.js bygger stederne). Spådamen fortæller, hvor de er,
// og slæden kører én derhen. Slå en krystal med hammeren, så flyver den hjem og svæver over sin sokkel i isslottet.
// Når alle seks er hjemme, holder vi nordlysfest i slottet. Yetien i hulen mod nord passer på sin krystal:
// han skal have ti snebolde (eller tryk), før han hopper væk.
// Isstaven fryser vand til is, lava til sten og monstre til isklodser — tryk på en isklods, så knuses den.
// Hvilke krystaller man har fundet, huskes på tabletten for hver verden (localStorage).

import * as THREE from "./three.js";
import { ID } from "./blokke.js";
import { NORDLYSKRYSTALLER, ISSLOT, ISSLOT_SOKLER, HJEMHØJDE, HAVNIVEAU } from "./uendelig.js";

const KRYSTALFARVER = ["#7ff5c4", "#5ae0ff", "#8aa8ff", "#c48cff", "#ff9ee0", "#b0ffa0"];
const ISFARVER = ["#ffffff", "#bfefff", "#7fdcff"].map(f => new THREE.Color(f));
const NORDLYSFARVER = KRYSTALFARVER.map(f => new THREE.Color(f));
const YETI = NORDLYSKRYSTALLER.find(k => k.slags === "yetihule");
const IGLOBY = NORDLYSKRYSTALLER.find(k => k.slags === "iglobyen");

// Slædens overgang: en hvid fejning hen over skærmen med en slæde og snefnug
const STIL = `
#slædeTur { position: fixed; inset: 0; z-index: 60; pointer-events: none; opacity: 0; transition: opacity .45s;
  background: radial-gradient(circle at 50% 55%, #ffffff 0%, #e6f6ff 45%, #a8d8ff 100%); display: grid; place-items: center; }
#slædeTur.vis { opacity: 1; }
#slædeTur .slæde { font-size: 110px; animation: slædeKør 1.4s ease-in-out infinite; filter: drop-shadow(0 8px 10px #0003); }
#slædeTur .tekst { position: absolute; bottom: 18%; font: 800 30px system-ui, sans-serif; color: #2a5a8a; }
@keyframes slædeKør { 0% { transform: translateX(-40vw) rotate(-4deg); } 100% { transform: translateX(40vw) rotate(4deg); } }
.eventyr-panel .krystaller { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 10px 0; }
.eventyr-panel .krystal { background: #eef8ff; border: 3px solid #cfe8ff; border-radius: 16px; padding: 6px; text-align: center; font-size: 15px; }
.eventyr-panel .krystal.fundet { background: #e6fff4; border-color: #7ff5c4; }
.eventyr-panel .krystal b { display: block; font-size: 34px; }
`;

export class Frost {
  // s: { scene, verden, sp, kamera, dyr, land, frø, lyd, besked, sig, fest, guldRegn, fyrværkeriShow, partikel, sætHer, flash(farve),
  //      eventyr() → Eventyr, nytDyr(def, x, y, z), dyrDef(id), puf(d), slag(d) → true hvis dyret klarede den, monster(d),
  //      flytTil(x, z, yaw), nordlysPuls(sek), nat() → true om natten, konfetti() }
  constructor(s) {
    this.s = s;
    this.nøgle = `broekraft-frost-${s.frø}`;
    this.gem = this.læs();
    this.t = 0; this.tjek = 0; this.lydTid = 0; this.frysTid = 0; this.yeti = null; this.yetiHilst = false;
    this.stormTid = 0; this.næsteStorm = 150 + Math.random() * 120;
    const st = document.createElement("style"); st.textContent = STIL; document.head.appendChild(st);
    this.overgang = document.createElement("div"); this.overgang.id = "slædeTur";
    this.overgang.innerHTML = `<div class="slæde">🛷</div><div class="tekst"></div>`;
    document.body.appendChild(this.overgang);
    this.lavSlotKrystaller();
    this.lavGlimt();
    this.lavStorm();
  }
  læs() {
    let g = null;
    try { g = JSON.parse(localStorage.getItem(this.nøgle) || "null"); } catch (_) {}
    return Object.assign({ fundet: [], fest: false, yeti: false }, g || {});
  }
  gemNu() { try { localStorage.setItem(this.nøgle, JSON.stringify(this.gem)); } catch (_) {} }

  // ---------- Krystaljagten (spådamen bruger den som de "magiske sten") ----------
  mangler() { return NORDLYSKRYSTALLER.find(k => !this.gem.fundet.includes(k.id)) || null; }
  jagt() {
    return {
      mangler: () => { const k = this.mangler(); return k ? { ...k, verden: "Frostlandet" } : null; },
      fundet: () => this.gem.fundet, alle: () => NORDLYSKRYSTALLER,
      rejsTil: k => this.slæde(k.id),
      rejseKnap: "🛷 Kør derhen med slæden!",
      tekst: (k, antal) => `${antal ? `Du har fundet ${antal} af de seks nordlyskrystaller!` : "Ude i Frostlandet ligger seks nordlyskrystaller, der får nordlyset til at danse."} ${k.ikon} ${k.navn} ligger ${k.hvor}. Vil du køre derhen med slæden?`,
    };
  }
  // Pillen ved guldet (💎 2/6): tryk for at se krystallerne og køre med slæden
  lavPille() {
    if (this.pille) return;
    const t = document.getElementById("guldTæller");
    if (!t) return;
    this.pille = document.createElement("div"); this.pille.className = "pille"; this.pille.style.borderColor = "#7ff5c4"; this.pille.style.cursor = "pointer";
    this.pille.addEventListener("click", () => this.visKrystaller());
    t.prepend(this.pille);
    this.opdaterPille();
  }
  opdaterPille() { if (this.pille) this.pille.textContent = `💎 ${this.gem.fundet.length}/6`; }
  visKrystaller() {
    const e = this.s.eventyr();
    if (!e) return;
    this.s.lyd.magi();
    const n = this.gem.fundet.length, næste = this.mangler();
    const tekst = n === 6 ? (this.gem.fest ? "Alle seks nordlyskrystaller svæver i isslottet. Nordlyset danser hver nat!" : "Du har fundet alle seks! Kør hjem til isslottet, så holder vi nordlysfest!")
      : næste ? `Du har fundet ${n} af de seks nordlyskrystaller. ${næste.ikon} ${næste.navn} ligger ${næste.hvor}.` : "";
    const kort = NORDLYSKRYSTALLER.map((k, i) => {
      const f = this.gem.fundet.includes(k.id);
      return `<div class="krystal ${f ? "fundet" : ""}"><b>${f ? "💎" : k.ikon}</b>${f ? "✅ " : ""}${k.navn}</div>`;
    }).join("");
    const h = { hør: () => this.s.sig(tekst), hjem: () => { e.lukPanel(); this.slæde("hjem"); }, luk: () => e.lukPanel() };
    if (næste) h.kør = () => { e.lukPanel(); this.slæde(næste.id); };
    e.visPanel(`<div class="hoved"><div class="portræt">🌌</div><div class="tale">${tekst}</div></div><div class="krystaller">${kort}</div>
      <div class="knapper"><button data-k="hør">🔊 Hør igen</button>${næste ? `<button data-k="kør">🛷 Kør til ${næste.ikon}</button>` : ""}
      <button class="anden" data-k="hjem">🏰 Hjem til isslottet</button><button class="anden" data-k="luk">✖️ Luk</button></div>`, h);
    this.s.sig(tekst);
  }

  // ---------- Slæden: ding-ding, en hvid fejning — og så er man fremme ----------
  slæde(id) {
    if (this.kører) return;
    const k = NORDLYSKRYSTALLER.find(n => n.id === id);
    const mål = id === "hjem" ? { x: ISSLOT.x - ISSLOT.r - 4 + 0.5, z: ISSLOT.z + 0.5, yaw: -Math.PI / 2 } : this.s.land.frostSted(id);
    if (!mål) return;
    this.kører = true;
    this.overgang.querySelector(".tekst").textContent = id === "hjem" ? "Hjem til isslottet …" : `Til ${k.navn} …`;
    this.overgang.classList.add("vis");
    this.s.lyd.slæde();
    setTimeout(() => this.s.flytTil(mål.x, mål.z, mål.yaw), 700);
    setTimeout(() => {
      this.overgang.classList.remove("vis"); this.kører = false;
      this.s.besked(id === "hjem" ? "🏰 Velkommen hjem til isslottet!" : `🛷 Ding-ding! ${k.ikon} ${k.navn} er lige her — ${k.hvor}.`, 4500);
      if (id === "yeti") this.yetiHilst = false;
    }, 1500);
  }

  // ---------- En nordlyskrystal bliver slået ----------
  // Passer yetien på krystallen? Så kan man ikke tage den endnu (spil.js spørger, før blokken fjernes)
  vogter(hit) {
    const k = this.krystalVed(hit);
    if (!k || k.id !== "yeti" || !this.yeti || !this.s.dyr.includes(this.yeti)) return false;
    if (Math.hypot(this.yeti.pos.x - hit.x, this.yeti.pos.z - hit.z) > 40) return false;
    this.s.lyd.dyrLyd("uaah"); this.yeti.klap();
    this.s.besked("🦍 UAAAH! Yetien passer på sin krystal. Kast snebolde på ham — eller frys ham med isstaven!", 4500);
    return true;
  }
  krystalVed(hit) {
    let bedst = null, bd = 40;
    for (const k of NORDLYSKRYSTALLER) { const d = Math.hypot(k.x - hit.x, k.z - hit.z); if (d < bd) { bd = d; bedst = k; } }
    return bedst;
  }
  fandtKrystal(hit) {
    const { s } = this, k = this.krystalVed(hit), c = { x: hit.x + 0.5, y: hit.y + 0.5, z: hit.z + 0.5 };
    for (let i = 0; i < 70; i++) {                                  // et udbrud af nordlysets farver, der stiger op
      const a = Math.random() * Math.PI * 2, f = 1 + Math.random() * 3;
      s.partikel(c.x, c.y, c.z, NORDLYSFARVER[i % 6], Math.cos(a) * f, 3 + Math.random() * 5, Math.sin(a) * f, 1.2 + Math.random(), -0.15, 0.9);
    }
    s.lyd.nordlys(); s.flash("#8affd0"); s.nordlysPuls(20);
    if (!k || this.gem.fundet.includes(k.id)) { s.besked("✨ Krystallen glimter — den har du allerede fundet!", 2500); return; }
    this.gem.fundet.push(k.id); this.gemNu(); this.opdaterPille();
    const n = this.gem.fundet.length;
    s.eventyr()?.fåGuld(10);
    s.fest(); s.konfetti();
    const tekst = n === 6 ? `Du fandt ${k.navn}! Nu har du alle seks! Kør hjem til isslottet, så holder vi nordlysfest!`
      : `Du fandt ${k.navn}! Det er nummer ${n} af seks. Den flyver hjem til isslottet.`;
    s.besked(`💎 ${tekst}`, 5000); s.sig(tekst);
    this.visSlotKrystaller();
    if (n === 6) setTimeout(() => this.visKrystaller(), 5200);
  }

  // ---------- Isslottet: de fundne krystaller svæver over soklerne, og når alle er hjemme, holder vi fest ----------
  lavSlotKrystaller() {
    const glød = lavGlødTekstur();
    this.slotKrystaller = ISSLOT_SOKLER.map((p, i) => {
      const g = new THREE.Group(), farve = KRYSTALFARVER[i];
      const krystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.42), new THREE.MeshBasicMaterial({ color: farve, transparent: true, opacity: 0.88 }));
      krystal.scale.set(0.75, 1.35, 0.75);
      const kerne = new THREE.Mesh(new THREE.OctahedronGeometry(0.18), new THREE.MeshBasicMaterial({ color: "#ffffff" }));
      const lys = new THREE.Sprite(new THREE.SpriteMaterial({ map: glød, color: farve, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
      lys.scale.setScalar(2.6);
      const stråle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.4, 14, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: farve, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      stråle.position.y = 7;
      g.add(krystal, kerne, lys, stråle);
      g.position.set(p.x + 0.5, p.y + 2.9, p.z + 0.5);
      g.visible = false;
      this.s.scene.add(g);
      return { g, krystal, kerne, lys, stråle, id: NORDLYSKRYSTALLER[i].id };
    });
    // den store stråle fra nordlysbrønden midt i slottet (efter festen)
    this.slotStråle = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.2, 60, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: "#8affd0", transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    this.slotStråle.position.set(ISSLOT.x + 0.5, HJEMHØJDE + 32, ISSLOT.z + 0.5);
    this.slotStråle.visible = false;
    this.s.scene.add(this.slotStråle);
    this.visSlotKrystaller();
  }
  visSlotKrystaller() {
    for (const k of this.slotKrystaller) k.g.visible = this.gem.fundet.includes(k.id);
    this.slotStråle.visible = this.gem.fest;
  }
  opdaterSlot(dt) {
    const t = this.t;
    this.slotKrystaller.forEach((k, i) => {
      if (!k.g.visible) return;
      k.krystal.rotation.y = t * 0.8 + i; k.kerne.rotation.y = -t * 1.3;
      k.g.position.y = ISSLOT_SOKLER[i].y + 2.9 + Math.sin(t * 1.6 + i) * 0.18;
      k.lys.material.opacity = 0.6 + Math.sin(t * 2.4 + i * 1.7) * 0.2;
      k.stråle.material.opacity = (this.gem.fest ? 0.26 : 0.12) + Math.sin(t * 1.3 + i) * 0.05;
    });
    if (this.slotStråle.visible) { this.slotStråle.material.color.setHSL(0.42 + Math.sin(t * 0.3) * 0.15, 0.9, 0.7); this.slotStråle.rotation.y = t * 0.4; }
  }
  // Barnet er i isslottet med alle seks krystaller: nordlysfest!
  nordlysfest() {
    const { s } = this;
    this.gem.fest = true; this.gemNu(); this.visSlotKrystaller();
    s.lyd.nordlys(); s.flash("#c48cff"); s.nordlysPuls(180);
    s.fyrværkeriShow(); s.konfetti(); s.guldRegn(); s.fest();
    s.eventyr()?.fåGuld(50);
    const tekst = "Hurra! Alle seks nordlyskrystaller er hjemme! Nu danser nordlyset over hele Frostlandet. Du får halvtreds guldmønter!";
    s.besked(`🌌 ${tekst}`, 7000); s.sig(tekst);
    for (let i = 0; i < 120; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * ISSLOT.r;
      s.partikel(ISSLOT.x + 0.5 + Math.cos(a) * r, HJEMHØJDE + 1.5, ISSLOT.z + 0.5 + Math.sin(a) * r, NORDLYSFARVER[i % 6], 0, 4 + Math.random() * 7, 0, 2 + Math.random(), -0.1, 1.1);
    }
  }
  iSlottet() {
    const p = this.s.sp.pos;
    return Math.abs(p.x - ISSLOT.x - 0.5) < ISSLOT.r && Math.abs(p.z - ISSLOT.z - 0.5) < ISSLOT.r && p.y < HJEMHØJDE + 9;
  }

  // ---------- Yetien i hulen mod nord ----------
  opdaterYeti() {
    const { s } = this, p = s.sp.pos, afst = Math.hypot(p.x - YETI.x, p.z - YETI.z);
    if (this.yeti && !s.dyr.includes(this.yeti)) this.yeti = null;   // væk (langt væk bliver dyrene glemt) — han kommer igen
    if (this.gem.yeti || this.gem.fundet.includes("yeti")) return;
    if (!this.yeti && afst < 70 && s.verden.hentet(YETI.x, YETI.z)) {
      const g = Math.max(HAVNIVEAU + 1, s.land.højde(YETI.x, YETI.z));
      this.yeti = s.nytDyr(s.dyrDef("yeti"), YETI.x + 0.5, g + 1.05, YETI.z - 1.5);
      this.yeti.boss = true;
    }
    if (this.yeti && !this.yetiHilst && Math.hypot(p.x - this.yeti.pos.x, p.z - this.yeti.pos.z) < 18) {
      this.yetiHilst = true;
      s.lyd.dyrLyd("uaah");
      const tekst = "Uaaah! Den store yeti passer på sin nordlyskrystal. Kast ti snebolde på ham, så hopper han væk!";
      s.besked(`🦍 ${tekst}`, 5000); s.sig(tekst);
    }
  }

  // Yetien har fået ti snebolde (eller tryk) og siger puf (spil.js kalder den fra puf())
  yetiVæk() {
    if (this.gem.yeti) return;
    this.gem.yeti = true; this.gemNu(); this.yeti = null;
    const tekst = "Yetien griner, laver en kolbøtte og hopper ud i sneen. Nu kan du tage hans krystal!";
    this.s.besked(`🦍 ${tekst}`, 5000); this.s.sig(tekst);
  }

  // ---------- Isstaven: en kold stråle af glimtende is ----------
  stråle() {
    const { s } = this, { verden, kamera, partikel } = s, r = new THREE.Vector3();
    kamera.getWorldDirection(r);
    const fra = kamera.position.clone().addScaledVector(r, 0.7); fra.y -= 0.3;
    for (let i = 0; i < 14; i++) {
      const f = 9 + Math.random() * 4;
      partikel(fra.x, fra.y, fra.z, ISFARVER[i % 3], r.x * f + (Math.random() - 0.5) * 1.2, r.y * f + 0.4 + (Math.random() - 0.5) * 1.2, r.z * f + (Math.random() - 0.5) * 1.2, 0.5 + Math.random() * 0.3, 0.12, 0.55);
    }
    if (this.t - this.lydTid > 0.25) { this.lydTid = this.t; s.lyd.frys(); }
    let frosset = 0;
    const set = new Set(), b = 0.6;
    for (let t = 0.8; t <= 9; t += 0.5) {                           // gå hen ad strålen og se, hvad den rammer
      const px = fra.x + r.x * t, py = fra.y + r.y * t, pz = fra.z + r.z * t;
      let ramt = false;
      for (const [ox, oy, oz] of [[0, 0, 0], [b, 0, 0], [-b, 0, 0], [0, b, 0], [0, -b, 0], [0, 0, b], [0, 0, -b]]) {
        const x = Math.floor(px + ox), y = Math.floor(py + oy), z = Math.floor(pz + oz), k = `${x},${y},${z}`;
        if (set.has(k)) continue;
        set.add(k);
        const id = verden.hent(x, y, z), væske = verden.væske[id];
        if (væske === "vand") { s.sætHer(x, y, z, ID.Is); this.isGlimt(x, y, z); frosset++; }        // vand bliver til is
        else if (id === ID.Lava) { s.sætHer(x, y, z, ID.Obsidian); this.isGlimt(x, y, z); frosset++; }
        else if (væske === "lava") { s.sætHer(x, y, z, ID.Sten); this.isGlimt(x, y, z); frosset++; }
        else if (id === ID.Ild) { s.sætHer(x, y, z, 0); this.isGlimt(x, y, z); frosset++; }
        if (!ox && !oy && !oz && verden.fast[id]) ramt = true;
      }
      if (ramt) break;
    }
    const tmp = new THREE.Vector3();
    for (const d of s.dyr) {                                         // dyr og monstre i strålen bliver til isklodser
      if (d.frossen > 0 || d.kæledyr) continue;
      tmp.copy(d.pos).sub(fra); tmp.y += d.h * 0.5;
      const t = tmp.dot(r);
      if (t < 0.5 || t > 9 || tmp.addScaledVector(r, -t).length() > 1.3) continue;
      d.frys(d.def.klap === "puf" ? 7 : 3);
      for (let i = 0; i < 16; i++) partikel(d.pos.x, d.pos.y + d.h * 0.6, d.pos.z, ISFARVER[i % 3], (Math.random() - 0.5) * 3, 1 + Math.random() * 3, (Math.random() - 0.5) * 3, 0.7, 0.6, 0.7);
      frosset++;
    }
    if (frosset && this.t - this.frysTid > 0.8) { this.frysTid = this.t; s.eventyr()?.hændelse("frys"); }
  }
  isGlimt(x, y, z) {
    for (let i = 0; i < 4; i++) this.s.partikel(x + Math.random(), y + 0.9, z + Math.random(), ISFARVER[i % 3], (Math.random() - 0.5) * 1.5, 1 + Math.random() * 2, (Math.random() - 0.5) * 1.5, 0.6, 0.4, 0.6);
  }
  // Tryk på et frosset dyr: isen springer i stykker. Monstrene siger puf (yetien mister tre "liv"), dyrene tør op og bliver glade
  knas(d) {
    const { s } = this;
    s.lyd.isKnas();
    for (let i = 0; i < 26; i++) s.partikel(d.pos.x + (Math.random() - 0.5) * 0.8, d.pos.y + Math.random() * d.h * 1.4, d.pos.z + (Math.random() - 0.5) * 0.8, ISFARVER[i % 3],
      (Math.random() - 0.5) * 5, 2 + Math.random() * 4, (Math.random() - 0.5) * 5, 0.8 + Math.random() * 0.4, 1, 0.8);
    d.tø();
    if (d.def.klap !== "puf") { d.klap(); return; }
    if (d.def.slag && (d.slag ?? d.def.slag) > 3) { d.slag = (d.slag ?? d.def.slag) - 3; d.klap(); return; }   // store monstre tåler lidt mere
    s.monster(d); s.puf(d);
  }

  // ---------- Glimt i luften: diamantstøv, der funkler i lyset ----------
  lavGlimt() {
    const N = 260, pos = new Float32Array(N * 3), farve = new Float32Array(N * 3);
    this.glimtData = Array.from({ length: N }, () => ({ fase: Math.random() * 100, fart: 2 + Math.random() * 4, f: new THREE.Color(Math.random() < 0.5 ? "#ffffff" : "#bfefff") }));
    for (let i = 0; i < N; i++) pos.set([(Math.random() - 0.5) * 28, Math.random() * 12, (Math.random() - 0.5) * 28], i * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(farve, 3));
    this.glimt = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.11, map: lavGlødTekstur(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.glimt.frustumCulled = false;
    this.s.scene.add(this.glimt);
  }
  opdaterGlimt(dt) {
    const p = this.glimt.geometry.attributes.position.array, c = this.glimt.geometry.attributes.color.array, k = this.s.kamera.position, t = this.t;
    for (let i = 0; i < this.glimtData.length; i++) {
      const j = i * 3, d = this.glimtData[i];
      p[j] += Math.sin(t * 0.3 + d.fase) * 0.15 * dt; p[j + 1] -= 0.12 * dt; p[j + 2] += Math.cos(t * 0.25 + d.fase) * 0.15 * dt;
      if (p[j] < k.x - 14) p[j] += 28; if (p[j] > k.x + 14) p[j] -= 28;
      if (p[j + 2] < k.z - 14) p[j + 2] += 28; if (p[j + 2] > k.z + 14) p[j + 2] -= 28;
      if (p[j + 1] < k.y - 4) p[j + 1] += 12; if (p[j + 1] > k.y + 8) p[j + 1] -= 12;
      const blink = 0.08 + 0.92 * Math.pow(Math.max(0, Math.sin(t * d.fart + d.fase)), 10);   // de fleste er svage — af og til funkler et
      c[j] = d.f.r * blink; c[j + 1] = d.f.g * blink; c[j + 2] = d.f.b * blink;
    }
    this.glimt.geometry.attributes.position.needsUpdate = true; this.glimt.geometry.attributes.color.needsUpdate = true;
  }

  // ---------- Snestorm: af og til blæser det op, og store fnug fyger vandret forbi ----------
  lavStorm() {
    const N = 900, pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) pos.set([(Math.random() - 0.5) * 50, Math.random() * 24, (Math.random() - 0.5) * 50], i * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.storm = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.2, map: lavGlødTekstur(), color: "#ffffff", transparent: true, opacity: 0, depthWrite: false }));
    this.storm.frustumCulled = false; this.storm.visible = false;
    this.stormStyrke = 0; this.vind = Math.random() * Math.PI * 2;
    this.s.scene.add(this.storm);
  }
  opdaterStorm(dt) {
    if (this.stormTid > 0) this.stormTid -= dt;
    else if ((this.næsteStorm -= dt) <= 0) {
      this.stormTid = 30 + Math.random() * 20; this.næsteStorm = 200 + Math.random() * 200; this.vind = Math.random() * Math.PI * 2;
      this.s.besked("🌨️ Snestorm! Hold fast i huen!", 3000); this.s.lyd.vind?.();
    }
    this.stormStyrke += ((this.stormTid > 0 ? 1 : 0) - this.stormStyrke) * Math.min(1, dt * 0.5);
    this.storm.visible = this.stormStyrke > 0.02;
    if (!this.storm.visible) return;
    this.storm.material.opacity = this.stormStyrke * 0.85;
    const p = this.storm.geometry.attributes.position.array, k = this.s.kamera.position, vx = Math.cos(this.vind) * 14, vz = Math.sin(this.vind) * 14;
    for (let i = 0; i < p.length; i += 3) {
      p[i] += (vx + Math.sin(this.t * 2 + i) * 2) * dt; p[i + 1] -= (2.5 + (i % 5) * 0.4) * dt; p[i + 2] += (vz + Math.cos(this.t * 1.7 + i) * 2) * dt;
      if (p[i] < k.x - 25) p[i] += 50; if (p[i] > k.x + 25) p[i] -= 50;
      if (p[i + 2] < k.z - 25) p[i + 2] += 50; if (p[i + 2] > k.z + 25) p[i + 2] -= 50;
      if (p[i + 1] < k.y - 10) p[i + 1] += 24; if (p[i + 1] > k.y + 14) p[i + 1] -= 24;
    }
    this.storm.geometry.attributes.position.needsUpdate = true;
  }

  // Mærkerne på kortet: isslottet og de seks krystaller (💎, når de er fundet)
  kortMærker() {
    return [{ x: ISSLOT.x, z: ISSLOT.z, ikon: "🏰", altid: true },
      ...NORDLYSKRYSTALLER.map(k => ({ x: k.x, z: k.z, ikon: this.gem.fundet.includes(k.id) ? "✅" : k.ikon, altid: true }))];
  }

  // ---------- Hvert billede ----------
  opdater(dt) {
    this.t += dt;
    this.lavPille();
    this.opdaterSlot(dt);
    this.opdaterGlimt(dt);
    this.opdaterStorm(dt);
    if ((this.tjek -= dt) > 0) return;
    this.tjek = 0.5;
    const p = this.s.sp.pos, e = this.s.eventyr();
    this.opdaterYeti();
    if (Math.hypot(p.x - IGLOBY.x, p.z - IGLOBY.z) < 32) e?.hændelse("iglo");
    if (this.iSlottet()) {
      e?.hændelse("isslot");
      if (this.gem.fundet.length === 6 && !this.gem.fest) this.nordlysfest();
    }
  }
}

// Et blødt, rundt lys (til glimtene, krystallernes skær og snefnuggene)
let glødTekstur = null;
function lavGlødTekstur() {
  if (glødTekstur) return glødTekstur;
  const c = document.createElement("canvas"); c.width = c.height = 32;
  const g = c.getContext("2d"), grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, "rgba(255,255,255,1)"); grad.addColorStop(0.25, "rgba(255,255,255,0.7)"); grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad; g.fillRect(0, 0, 32, 32);
  glødTekstur = new THREE.CanvasTexture(c);
  return glødTekstur;
}
