// ===== Isøerne: raketten, laviner, tossetoiletter og drillenisser =====
// Langt ude i Frostlandet ligger Isøerne, hvor alt er lavet af is (uendelig.js bygger øerne).
//   · Raketten står på raketrampen ved pladsen derhjemme. Tryk på den: 3 … 2 … 1 … LET! — og så er man på Raketøen.
//     På Raketøen står der en raket, der flyver hjem igen.
//   · Snebomben laver en lavine, hvor den lander (lavine.js). Sammen lægger serveren sneen, så alle ser den samme lavine.
//   · Tossetoiletterne hopper rundt på Toiletøen og klaprer med låget. Tryk på et, så skyller det ud: SKYL!
//   · Drillenisserne på Nisseøen lister hen til dig og kaster en snebold — og løber fnisende væk. Tryk for at fange en!
// Laviner, toiletter og nisser virker i alle verdener (snebomben og æggene kan tages med). Raketterne findes kun i Frostlandet.

import * as THREE from "./three.js";
import { BLOKKE, ID } from "./blokke.js";
import { lavLavine, lavineFri, BØLGE } from "./lavine.js";
import { ISØER, RAKETRAMPER } from "./uendelig.js";

const RØR = new THREE.CylinderGeometry(1, 1, 1, 16), KEGLE = new THREE.ConeGeometry(1, 1, 16), KASSE = new THREE.BoxGeometry(1, 1, 1);
const FARVE = {
  sne: new THREE.Color("#ffffff"), is: new THREE.Color("#cfeaff"), vand: new THREE.Color("#5ab8ff"), skum: new THREE.Color("#e8f6ff"),
  gnist: new THREE.Color("#ffc84a"), ild: new THREE.Color("#ff7a2a"), damp: new THREE.Color("#f4fbff"),
};

// Overgangen, mens raketten flyver: en mørkeblå himmel med stjerner og en raket, der suser over skærmen
const STIL = `
#raketTur { position: fixed; inset: 0; z-index: 60; pointer-events: none; opacity: 0; transition: opacity .5s; display: grid; place-items: center;
  background: radial-gradient(circle at 50% 60%, #3a5ab8 0%, #1a2a6a 50%, #0a1238 100%); }
#raketTur.vis { opacity: 1; }
#raketTur .raket { font-size: 120px; animation: raketSus 1.6s ease-in-out infinite; filter: drop-shadow(0 0 24px #ffc84a); }
#raketTur .stjerner { position: absolute; inset: 0; background-image: radial-gradient(2px 2px at 20% 30%, #fff, transparent),
  radial-gradient(2px 2px at 70% 20%, #fff, transparent), radial-gradient(3px 3px at 40% 75%, #bfefff, transparent),
  radial-gradient(2px 2px at 85% 65%, #fff, transparent), radial-gradient(2px 2px at 10% 85%, #fff, transparent); }
#raketTur .tekst { position: absolute; bottom: 18%; font: 800 30px system-ui, sans-serif; color: #fff6d0; }
@keyframes raketSus { 0% { transform: translate(-35vw, 20vh) rotate(45deg); } 100% { transform: translate(35vw, -20vh) rotate(45deg); } }
`;

export class Isøerne {
  // s: { scene, verden, sp, dyr, lyd, besked, sig, partikel, fx (Effekter), tilSkærm(pos, dy), tal(n) (stort tal på skærmen),
  //      flytTil(x, z, yaw), stopFlyv(), kører() → det, man kører i, skyd (affyr snebolde), eventyr() → Eventyr,
  //      online, net(), sæt(x, y, z, id) (alene: læg en blok og gem), puf(d) (et monster bliver til konfetti),
  //      fjernDyr(d) (et dyr forsvinder), ryst(n) (skærmen ryster), frost: true i Frostlandet }
  constructor(s) {
    this.s = s;
    this.t = 0; this.laviner = []; this.skyllede = new WeakSet(); this.tur = null; this.raketter = [];
    this.fløjet = false;
    if (!s.frost) return;
    const st = document.createElement("style"); st.textContent = STIL; document.head.appendChild(st);
    this.overgang = document.createElement("div"); this.overgang.id = "raketTur";
    this.overgang.innerHTML = `<div class="stjerner"></div><div class="raket">🚀</div><div class="tekst"></div>`;
    document.body.appendChild(this.overgang);
    for (const [hvor, r] of Object.entries(RAKETRAMPER)) this.raketter.push({ hvor, r, g: this.byggRaket(r) });
  }

  // ---------- Raketten: en stor raket af is på raketrampen ----------
  byggRaket(r) {
    const g = new THREE.Group(), mat = (f, glød = 0.12) => new THREE.MeshLambertMaterial({ color: f, emissive: new THREE.Color(f).multiplyScalar(glød) });
    const del = (geo, m, sx, sy, sz, x, y, z) => { const d = new THREE.Mesh(geo, m); d.scale.set(sx, sy, sz); d.position.set(x, y, z); g.add(d); return d; };
    const krop = mat("#d8eefc"), blå = mat("#3a8ae8", 0.2), hvid = mat("#f4fbff"), glas = mat("#7fe8ff", 0.6);
    del(RØR, krop, 1.15, 4.2, 1.15, 0, 3.1, 0);                                       // kroppen
    del(KEGLE, hvid, 1.15, 2.2, 1.15, 0, 6.3, 0);                                     // næsen
    del(RØR, blå, 1.2, 0.35, 1.2, 0, 2.0, 0); del(RØR, blå, 1.2, 0.35, 1.2, 0, 4.6, 0);   // to blå striber
    for (const v of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {                       // runde vinduer, der lyser, og fire finner
      const vindue = del(RØR, glas, 0.42, 0.12, 0.42, Math.sin(v) * 1.12, 3.5, Math.cos(v) * 1.12);
      vindue.rotation.set(Math.PI / 2, 0, 0); vindue.rotation.y = v; vindue.rotation.order = "YXZ";
      const finne = del(KASSE, blå, 0.18, 1.8, 1.1, Math.sin(v + Math.PI / 4) * 1.4, 1.5, Math.cos(v + Math.PI / 4) * 1.4);
      finne.rotation.y = v + Math.PI / 4;
    }
    del(RØR, mat("#8aa0b4"), 0.75, 0.6, 0.75, 0, 0.7, 0);                              // dysen
    const flamme = del(KEGLE, new THREE.MeshBasicMaterial({ color: "#ffb02e", transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }),
      0.65, 2.4, 0.65, 0, -0.9, 0);
    flamme.rotation.x = Math.PI; flamme.visible = false;
    g.position.set(r.x + 0.5, r.h + 1, r.z + 0.5);
    g.userData.flamme = flamme;
    this.s.scene.add(g);
    return g;
  }

  // Ramte fingeren en raket? Så begynder nedtællingen. stråle er en THREE.Raycaster, og maks er, hvor langt væk
  // den første blok er (en væg foran raketten skjuler den)
  tryk(stråle, maks = Infinity) {
    if (!this.raketter.length || this.tur) return false;
    for (const rk of this.raketter) {
      if (!rk.g.visible) continue;
      const h = stråle.intersectObject(rk.g, true)[0];
      if (h && h.distance < Math.min(14, maks)) { this.letTil(rk); return true; }
    }
    return false;
  }

  // 3 … 2 … 1 … LET!
  letTil(rk) {
    if (this.s.kører?.()) { this.s.besked("🚀 Stig ud først — så kan du flyve med raketten!", 3000); return; }
    this.s.stopFlyv?.();
    this.tur = { rk, fase: "tæl", t: 0, tal: 4, v: 0, mål: rk.hvor === "hjem" ? "ø" : "hjem" };
    this.s.besked(rk.hvor === "hjem" ? "🚀 Raketten flyver til Isøerne! Gør klar …" : "🚀 Raketten flyver hjem til Frostlandet! Gør klar …", 3000);
    this.s.lyd.tænd?.();
  }

  opdaterTur(dt) {
    const tur = this.tur;
    if (!tur) return;
    const { sp, partikel } = this.s, g = tur.rk.g, p = g.position, r = tur.rk.r;
    tur.t += dt;
    if (tur.fase === "tæl") {                                    // raketten ryster og damper — og tallene tæller ned
      const n = 3 - Math.floor(tur.t);
      if (n < tur.tal && n >= 1) { tur.tal = n; this.s.tal?.(n); this.s.lyd.klik?.(); }
      p.x = r.x + 0.5 + (Math.random() - 0.5) * 0.06 * tur.t;
      if (Math.random() < 0.5) partikel(p.x + (Math.random() - 0.5) * 2, p.y, p.z + (Math.random() - 0.5) * 2, FARVE.damp, (Math.random() - 0.5) * 4, 0.5, (Math.random() - 0.5) * 4, 1.4, -0.05, 4);
      if (tur.t > 3) { tur.fase = "let"; tur.t = 0; g.userData.flamme.visible = true; this.s.lyd.raketStart?.(); this.s.ryst?.(0.6); this.s.besked("🚀 LET!", 1500); }
    } else if (tur.fase === "let") {                             // op, op, op — med flammer, gnister og en sky af damp
      tur.v = Math.min(30, tur.v + 18 * dt); p.y += tur.v * dt;
      g.userData.flamme.scale.y = 2.2 + Math.random() * 1.2;
      for (let i = 0; i < 3; i++) partikel(p.x + (Math.random() - 0.5), p.y - 1, p.z + (Math.random() - 0.5), i ? FARVE.gnist : FARVE.ild,
        (Math.random() - 0.5) * 3, -6 - Math.random() * 4, (Math.random() - 0.5) * 3, 0.6, 0.3, 1.2);
      if (Math.random() < 0.6) partikel(p.x, p.y - 1.5, p.z, FARVE.damp, (Math.random() - 0.5) * 2, -1, (Math.random() - 0.5) * 2, 2.5, -0.02, 5);
      sp.pos.set(p.x, p.y + 7.6, p.z); sp.vel.set(0, 0, 0); sp.jord = false;   // man rider oven på raketten (kig ned!)
      if (tur.t > 2.3) { tur.fase = "rejs"; tur.t = 0; this.rejs(tur.mål); }
    } else if (tur.fase === "rejs") {
      sp.vel.set(0, 0, 0);
      if (tur.t > 1.8) this.slutTur();
    }
  }
  // Raketten står på sin rampe igen (klar til næste tur)
  slutTur() {
    const { g, r } = this.tur.rk;
    g.position.set(r.x + 0.5, r.h + 1, r.z + 0.5); g.userData.flamme.visible = false;
    this.tur = null;
  }

  // Flyv derhen: en stjernehimmel med en raket, og så er man fremme ved den anden rampe
  // (spådamens panel og Frostlandets 💎-panel bruger den også, uden nedtælling)
  rejs(mål = "ø") {
    if (!this.overgang || this.rejser) return;
    const r = RAKETRAMPER[mål];
    this.rejser = true;
    this.overgang.querySelector(".tekst").textContent = mål === "ø" ? "Til Isøerne …" : "Hjem til Frostlandet …";
    this.overgang.classList.add("vis");
    if (!this.tur) this.s.lyd.raketStart?.();
    // derhjemme kigger man hen mod pladsen, på Raketøen hen mod isbyen
    setTimeout(() => this.s.flytTil(mål === "ø" ? r.x - 4 + 0.5 : r.x + 5 + 0.5, r.z + 0.5, mål === "ø" ? Math.PI / 2 : -Math.PI / 2), 700);
    setTimeout(() => {
      this.overgang.classList.remove("vis"); this.rejser = false;
      if (mål === "ø") {
        this.s.besked("🏝️ Velkommen til Isøerne! Her er alt lavet af is. Kig på kortet: 🏔️ Lavinebjerget, 🚽 Toiletøen og 🧝 Nisseøen!", 6000);
        this.s.sig?.("Velkommen til Isøerne! Her er alt lavet af is.");
        this.s.eventyr?.()?.hændelse("isoerne");
      } else this.s.besked("🏡 Velkommen hjem! Raketten står klar, når du vil flyve igen.", 4000);
    }, 1500);
  }

  // Kortet: de to raketramper og de fire øer
  kortMærker() {
    if (!this.s.frost) return [];
    return [...Object.values(RAKETRAMPER).map(r => ({ x: r.x, z: r.z, ikon: "🚀", altid: true })),
      ...ISØER.filter(ø => ø.id !== "raket").map(ø => ({ x: ø.x, z: ø.z, ikon: ø.ikon, altid: true }))];
  }

  // ---------- Tossetoiletter og drillenisser ----------
  // Tryk på et dyr: tossetoilettet skyller ud, og drillenissen bliver fanget (væk: fjern nissen)
  trykDyr(d, væk) {
    if (d.def.id === "tossetoilet") { this.skyl(d); return true; }
    if (d.def.id === "drillenisse") { this.fang(d, væk); return true; }
    return false;
  }
  skyl(d) {
    const { lyd, fx, tilSkærm } = this.s;
    lyd.skyl?.(); d.klap(); d.skylT = 1.5;
    const p = tilSkærm(d.pos, d.h + 0.3);
    fx?.tekstPop(p.x, p.y, "SKYL! 🌀", { s: 46 });
    if (!this.skyllede.has(d)) { this.skyllede.add(d); this.s.eventyr?.()?.hændelse("toilet"); }
  }
  fang(d, væk) {
    const { lyd, fx, tilSkærm } = this.s;
    lyd.fnis?.();
    const p = tilSkærm(d.pos, d.h * 0.6);
    fx?.konfetti(p.x, p.y, { antal: 50 });
    fx?.tekstPop(p.x, p.y - 30, "Hihi! Du fangede mig! 🎁", { s: 34 });
    this.s.sig?.("Hihi! Du fangede mig!");
    this.s.eventyr?.()?.hændelse("nisse");
    væk?.();
  }
  // Nissen kaster en snebold efter dig (dyr.js siger til, når den er tæt nok på)
  kast(d) {
    const { sp, skyd, lyd, fx, tilSkærm } = this.s;
    const fra = new THREE.Vector3(d.pos.x, d.pos.y + d.h * 0.8, d.pos.z);
    const til = new THREE.Vector3(sp.pos.x, sp.pos.y + 1.4, sp.pos.z).sub(fra).normalize();
    til.y += 0.12;
    skyd?.affyr("snebold", fra, til, { afsender: "fjende" });
    lyd.fnis?.();
    const p = tilSkærm(d.pos, d.h + 0.4);
    fx?.tekstPop(p.x, p.y, "Hihi! 😜", { s: 40 });
  }
  opdaterVæsner(dt) {
    for (const d of this.s.dyr) {
      if (d.drillet) { d.drillet = false; this.kast(d); }
      if (d.skylT > 0) {                                         // toilettet snurrer rundt, og vandet hvirvler op
        d.skylT -= dt; d.yaw += dt * 14; d.målYaw = d.yaw;
        const v = this.t * 9, k = d.def.skala || 1;
        for (let i = 0; i < 2; i++) this.s.partikel(d.pos.x + Math.cos(v + i * Math.PI) * 0.3 * k, d.pos.y + 0.6 * k, d.pos.z + Math.sin(v + i * Math.PI) * 0.3 * k,
          i ? FARVE.vand : FARVE.skum, Math.cos(v + i * Math.PI) * 1.5, 3 + Math.random() * 2, Math.sin(v + i * Math.PI) * 1.5, 0.7, 0.6, 0.6);
      }
    }
  }

  // ---------- Laviner ----------
  // En snebombe er landet: alene laver tabletten selv lavinen, sammen spørger den serveren (der svarer med "bum")
  lavine(x, y, z) {
    this.s.eventyr?.()?.hændelse("lavine");
    if (this.s.online) { this.s.net()?.brag(x, y, z, "lavine"); return; }
    this.startLavine(x, y, z, true);
  }
  // Lav planen og vis lavinen (læg: alene lægger tabletten selv sneen — sammen kommer blokkene fra serveren)
  startLavine(x, y, z, læg = false) {
    const v = this.s.verden;
    if (this.laviner.length >= 3) return;
    const plan = lavLavine({ hent: (a, b, c) => v.hent(a, b, c), BLOKKE, ID, BY: v.BY, x, y, z });
    if (!plan.bølger.length) return;
    this.laviner.push({ plan, i: 0, t: 0, læg, skubbet: false });
    const sp = this.s.sp, afst = Math.hypot(sp.pos.x - x, sp.pos.z - z);
    this.s.lyd.lavine?.(afst);
    this.s.ryst?.(Math.max(0.2, 1.2 - afst / 50));
    if (afst < 60) this.s.besked(plan.flad ? "💥 SNEBOMBE!" : "🏔️ LAVINE! Sneen buldrer ned ad bjerget!", 2500);
  }
  opdaterLaviner(dt) {
    for (const l of [...this.laviner]) {
      l.t -= dt;
      while (l.t <= 0 && l.i < l.plan.bølger.length) { this.bølge(l, l.plan.bølger[l.i]); l.i++; l.t += BØLGE; }
      if (l.i >= l.plan.bølger.length) this.laviner.splice(this.laviner.indexOf(l), 1);
    }
  }
  // Én bølge: læg sneen (alene), lav en sky af sne, og skub dyr og børn med ned ad bakken
  bølge(l, blokke) {
    const { verden, partikel, sp, dyr } = this.s, { dx, dz } = l.plan;
    let cx = 0, cy = 0, cz = 0;
    blokke.forEach((b, i) => {
      if (l.læg && lavineFri(BLOKKE, verden.hent(b.x, b.y, b.z))) this.s.sæt(b.x, b.y, b.z, ID.Sne);
      cx += b.x; cy += b.y; cz += b.z;
      if (i % 3 === 0) partikel(b.x + 0.5, b.y + 1, b.z + 0.5, i % 2 ? FARVE.sne : FARVE.is,
        dx * 3 + (Math.random() - 0.5) * 3, 1.5 + Math.random() * 3, dz * 3 + (Math.random() - 0.5) * 3, 1 + Math.random() * 0.8, 0.25, 2.2);
    });
    if (!blokke.length) return;
    cx = cx / blokke.length + 0.5; cy /= blokke.length; cz = cz / blokke.length + 0.5;
    for (const d of [...dyr]) {                                  // monstre bliver til konfetti, dyrene glider med
      if (Math.hypot(d.pos.x - cx, d.pos.z - cz) > 3.5 || Math.abs(d.pos.y - cy) > 4) continue;
      if (d.def.klap === "puf") { this.s.puf?.(d); continue; }
      d.skub.set(dx * 7, 0, dz * 7); d.vel.y = 4; d.klapTid = 0.5;
    }
    if (!l.skubbet && Math.hypot(sp.pos.x - cx, sp.pos.z - cz) < 3.5 && Math.abs(sp.pos.y - cy) < 4) {   // wiii — man rider med på lavinen
      l.skubbet = true; sp.vel.x += dx * 9; sp.vel.z += dz * 9; sp.vel.y = Math.max(sp.vel.y, 5); sp.jord = false;
    }
  }

  // ---------- Hvert billede ----------
  opdater(dt) {
    this.t += dt;
    this.opdaterTur(dt);
    this.opdaterVæsner(dt);
    this.opdaterLaviner(dt);
    const { sp } = this.s;
    for (const rk of this.raketter) {                            // raketterne vises kun, når man er i nærheden
      const a = Math.hypot(sp.pos.x - rk.r.x, sp.pos.z - rk.r.z);
      rk.g.visible = a < 180 || this.tur?.rk === rk;
      if (rk.g.visible && !this.tur && a < 60 && Math.random() < dt * 3)   // lidt damp fra raketten, mens den venter
        this.s.partikel(rk.g.position.x + (Math.random() - 0.5) * 1.6, rk.r.h + 1.2, rk.g.position.z + (Math.random() - 0.5) * 1.6, FARVE.damp,
          (Math.random() - 0.5), 0.6, (Math.random() - 0.5), 1.5, -0.04, 3);
    }
    const kv = this.s.kører?.();                                // første tur i luften med den flyvende israket
    if (!this.fløjet && kv?.raket && kv.kraft && !kv.jord) { this.fløjet = true; this.s.eventyr?.()?.hændelse("israket"); }
  }
}
