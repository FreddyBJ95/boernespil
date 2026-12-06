// ===== Vakletårnet — byg et tårn af træklodser, så højt du tør, og puf det så omkuld =====
// Tryk et sted for at sætte den valgte klods. Den lander oven på det, der står der i forvejen.
// Fysikken (Rapier, den samme som i Nedrivningsfirmaet) får tårnet til at vakle og vælte helt af sig selv.
import * as THREE from "../byg-faelles/three.js";
import * as RAPIER from "../nedrivning/rapier/rapier.js";
import * as Lyd from "../broekraft/lyd.js";
import { lavMotor } from "../byg-faelles/motor.js";
import { lavUI, lavIkon, gem, hent } from "../byg-faelles/ui.js";
import { lavPynt } from "../byg-faelles/pynt.js";
import { KLODSER, FARVER, lavKlodsMesh, lavSpøgelsesKlods, lavKollidere } from "./klodser.js";
import { lavVærelse, lavGiraf, RUM } from "./vaerelse.js";

const henter = document.getElementById("henter");
await RAPIER.init();

// ---------- Motor, værelse og giraf ----------
const motor = lavMotor({
  canvas: document.getElementById("scene"), mål: [0, 2, 0], afstand: 17, drej: 0.78, hæld: 0.42,
  minAfstand: 8, maxAfstand: 34, minHæld: 0.12, maxHæld: 1.2, minDrej: 0.05, maxDrej: 1.52, skyggeStr: 11,
});
const { scene } = motor;
motor.himmellys.intensity = 1.35;
lavVærelse(scene);
const giraf = lavGiraf();
giraf.position.set(4.6, 0, -6.2);
giraf.rotation.y = 2.4;                                      // kigger ind mod tårnet
scene.add(giraf);
const pynt = lavPynt(motor);

// ---------- Fysikken: gulv og vægge står fast, klodserne falder ----------
const verden = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
verden.numSolverIterations = 8;
const fast = verden.createRigidBody(RAPIER.RigidBodyDesc.fixed());
verden.createCollider(RAPIER.ColliderDesc.cuboid(RUM, 0.5, RUM).setTranslation(0, -0.5, 0).setFriction(1), fast);
verden.createCollider(RAPIER.ColliderDesc.cuboid(RUM, 10, 0.5).setTranslation(0, 10, -RUM - 0.5), fast);
verden.createCollider(RAPIER.ColliderDesc.cuboid(0.5, 10, RUM).setTranslation(-RUM - 0.5, 10, 0), fast);

const klodser = [];                                         // { type, mesh, krop, fart }
let farveNr = 0;

// ---------- Sæt en klods: find det højeste punkt under den, og lad den lande blødt ----------
const ned = new THREE.Raycaster(), op = new THREE.Vector3(0, -1, 0);
function højdeUnder(x, z, type, drej) {
  const [fb, fd] = KLODSER[type].fod, c = Math.cos(drej), s = Math.sin(drej);
  const meshes = klodser.map(k => k.mesh);
  let top = 0;
  for (const [a, b] of [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]]) {
    const lx = a * (fb - 0.08), lz = b * (fd - 0.08);
    ned.set(new THREE.Vector3(x + lx * c + lz * s, 60, z - lx * s + lz * c), op);
    const træf = ned.intersectObjects(meshes, false)[0];
    if (træf) top = Math.max(top, træf.point.y);
  }
  return top;
}
function sætKlods(type, x, z, drej) {
  const y = højdeUnder(x, z, type, drej) + 0.18;
  const f = FARVER[farveNr++ % FARVER.length];
  const mesh = lavKlodsMesh(type, f);
  scene.add(mesh);
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), drej);
  const krop = verden.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y, z).setRotation(q).setCanSleep(true).setAngularDamping(0.3));
  for (const k of lavKollidere(RAPIER, type)) verden.createCollider(k, krop);
  const klods = { type, mesh, krop, sidsteFart: 0, født: motor.tid };
  klodser.push(klods);
  synk(klods);
  pynt.hopInd(mesh, { fra: 0.6 });
  Lyd.sæt("træ");
  return klods;
}
function fjernKlods(klods, medHop = true) {
  verden.removeRigidBody(klods.krop);
  klodser.splice(klodser.indexOf(klods), 1);
  if (medHop) pynt.hopUd(klods.mesh); else scene.remove(klods.mesh);
}
function synk(k) {
  const t = k.krop.translation(), r = k.krop.rotation();
  k.mesh.position.set(t.x, t.y, t.z);
  k.mesh.quaternion.set(r.x, r.y, r.z, r.w);
}

// ---------- Hvor peger fingeren? På en klods = oven på den. På gulvet = dér ----------
function sigtePunkt(x, y) {
  const ting = motor.ramTing(x, y, klodser.map(k => k.mesh), false);
  if (ting) {
    const k = klodser.find(k => k.mesh === ting.object), c = k.mesh.position;
    const normal = ting.face.normal.clone().transformDirection(k.mesh.matrixWorld);
    if (normal.y < 0.6) return { x: c.x, z: c.z };          // på siden: stil den ovenpå, midt på
    const dx = Math.round((ting.point.x - c.x) * 2) / 2, dz = Math.round((ting.point.z - c.z) * 2) / 2;
    return { x: c.x + dx, z: c.z + dz };
  }
  const p = motor.ramPlan(x, y, 0);
  // Trykkede man lige over et tårn, var det nok toppen, man mente: så stilles klodsen dér
  const top = nærmesteTop(motor.stråle(x, y).ray, p);
  if (top) return top;
  if (!p || Math.abs(p.x) > RUM - 0.6 || Math.abs(p.z) > RUM - 0.6) return null;
  return { x: Math.round(p.x * 2) / 2, z: Math.round(p.z * 2) / 2 };
}
function nærmesteTop(ray, gulvPunkt) {
  let bedst = null, bedstY = -1;
  const boks = new THREE.Box3(), top = new THREE.Vector3(), over = new THREE.Vector3();
  for (const k of klodser) {
    boks.setFromObject(k.mesh);
    top.set(k.mesh.position.x, boks.max.y, k.mesh.position.z);
    over.copy(top).y += 2.2;                                 // luften lige over klodsen tæller også med
    if (ray.distanceSqToSegment(top, over) > 0.75 * 0.75) continue;
    if (gulvPunkt && ray.origin.distanceTo(top) > ray.origin.distanceTo(gulvPunkt)) continue;
    if (top.y > bedstY) { bedstY = top.y; bedst = { x: top.x, z: top.z }; }
  }
  return bedst;
}
// Lange klodser vender altid på tværs af skærmen, så man kan se dem forfra
const kameraDrej = () => Math.round(motor.styr.nu.drej / (Math.PI / 2)) * (Math.PI / 2);

let valgt = "terning", spøgelse = null, sigte = null;
function visSpøgelse(x, y) {
  sigte = sigtePunkt(x, y);
  if (!sigte) { if (spøgelse) spøgelse.visible = false; return; }
  if (!spøgelse || spøgelse.userData.type !== valgt) {
    if (spøgelse) scene.remove(spøgelse);
    spøgelse = lavSpøgelsesKlods(valgt);
    spøgelse.userData.type = valgt;
    scene.add(spøgelse);
  }
  const d = kameraDrej();
  spøgelse.visible = true;
  spøgelse.position.set(sigte.x, højdeUnder(sigte.x, sigte.z, valgt, d) + 0.02, sigte.z);
  spøgelse.rotation.y = d;
}
const skjulSpøgelse = () => { if (spøgelse) spøgelse.visible = false; };

motor.på("ned", p => { Lyd.klar(); visSpøgelse(p.x, p.y); });
motor.på("flyt", p => visSpøgelse(p.x, p.y));
motor.på("svæv", p => visSpøgelse(p.x, p.y));
motor.på("afbryd", skjulSpøgelse);
motor.på("op", p => {
  visSpøgelse(p.x, p.y);
  if (sigte) { sætKlods(valgt, sigte.x, sigte.z, kameraDrej()); gemTårn(); }
  if (!matchMedia("(hover: hover)").matches) skjulSpøgelse();
});

// ---------- Puf! En stor, blød bold triller ind og vælter tårnet ----------
let bold = null;
function puf() {
  Lyd.klar();
  if (bold) { verden.removeRigidBody(bold.krop); scene.remove(bold.mesh); }
  if (!klodser.length) { ui.sig("Byg et tårn først!"); return; }
  // sigt efter midten af det højeste tårn
  const højest = klodser.reduce((a, k) => (k.mesh.position.y > a.mesh.position.y ? k : a));
  const mål = new THREE.Vector3(højest.mesh.position.x, 0, højest.mesh.position.z);
  // bolden kastes i en lille bue, så den rammer tårnet et stykke oppe
  const ramHøjde = Math.min(4, Math.max(0.9, højde * 0.4));
  const fra = motor.kamera.position.clone().setY(0).sub(mål).normalize().multiplyScalar(7).add(mål).setY(ramHøjde + 1.6);
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.9, 28, 18), new THREE.MeshLambertMaterial({ color: "#ff6fa0" }));
  const stribe = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.1, 8, 32), new THREE.MeshLambertMaterial({ color: "#ffffff" }));
  mesh.add(stribe); mesh.castShadow = true;
  scene.add(mesh);
  const krop = verden.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(fra.x, fra.y, fra.z).setCcdEnabled(true));
  verden.createCollider(RAPIER.ColliderDesc.ball(0.9).setDensity(4).setRestitution(0.5).setFriction(0.6), krop);
  const v = mål.clone().sub(fra).setY(0).normalize().multiplyScalar(12);
  krop.setLinvel({ x: v.x, y: 0.6, z: v.z }, true);
  bold = { mesh, krop, tid: 0 };
  for (const k of klodser) k.krop.wakeUp();
  Lyd.boing();
}

// ---------- Fortryd og ryd op ----------
function fortryd() {
  Lyd.klar();
  const sidste = klodser.at(-1);
  if (sidste) { fjernKlods(sidste); Lyd.vælg(); gemTårn(); }
}
function rydOp() {
  Lyd.klar();
  [...klodser].forEach((k, i) => setTimeout(() => { if (klodser.includes(k)) fjernKlods(k); }, i * 40));
  Lyd.puf();
  rekordNu = 0;
  setTimeout(gemTårn, klodser.length * 40 + 50);
}

// ---------- Højdemåleren i venstre side: mus, kat, hund, hest, giraf, hus og træ ----------
const TRIN = [
  { h: 0.5, ikon: "🐭", navn: "musen" }, { h: 1, ikon: "🐱", navn: "katten" }, { h: 2, ikon: "🐶", navn: "hunden" },
  { h: 3, ikon: "🐴", navn: "hesten" }, { h: 5.5, ikon: "🦒", navn: "giraffen" }, { h: 8, ikon: "🏠", navn: "huset" }, { h: 11, ikon: "🌳", navn: "træet" },
];
const MAKS = 12;
const måler = document.createElement("div");
måler.className = "maaler";
måler.innerHTML = `<div class="maaler-stang"><div class="maaler-fyld"></div></div>` +
  TRIN.map(t => `<div class="maaler-trin" style="bottom:${(t.h / MAKS) * 100}%"><span>${t.ikon}</span></div>`).join("") +
  `<div class="maaler-dig"><span>Dit tårn</span></div>`;
document.body.append(måler);
const fyld = måler.querySelector(".maaler-fyld"), dig = måler.querySelector(".maaler-dig"), trinEl = [...måler.querySelectorAll(".maaler-trin")];

let højde = 0, rekordNu = 0, bedsteNu = 0, faldTid = 0;
const tmpBoks = new THREE.Box3();
function målHøjde() {
  let h = 0;
  for (const k of klodser) {
    const v = k.krop.linvel();
    if (Math.hypot(v.x, v.y, v.z) > 0.35 || motor.tid - k.født < 0.4) continue;   // kun klodser, der står stille
    tmpBoks.setFromObject(k.mesh);
    h = Math.max(h, tmpBoks.max.y);
  }
  return h;
}
function opdaterMåler() {
  const ny = målHøjde();
  // tårnet væltede: det var meget højere for lidt siden
  if (højde - ny > 2.2 && motor.tid - faldTid > 3) {
    faldTid = motor.tid;
    Lyd.knus("træ");
    ui.sig("BUM! Tårnet væltede!");
  }
  højde = ny;
  const andel = Math.min(1, højde / MAKS);
  fyld.style.height = andel * 100 + "%";
  dig.style.bottom = andel * 100 + "%";
  trinEl.forEach((e, i) => e.classList.toggle("naaet", højde >= TRIN[i].h));
  // nyt trin nået i denne omgang: fest! (men ikke for det gemte tårn, der står der, når spillet åbner)
  const nået = TRIN.filter(t => højde >= t.h - 0.05).length;
  if (nået > rekordNu) {
    const t = TRIN[nået - 1];
    rekordNu = nået;
    if (nået >= 2 && motor.tid > 1.5) {
      ui.sig(`Højere end ${t.navn}!`);
      window.Effekter?.fanfare();
      const p = motor.tilSkærm(new THREE.Vector3(0, højde, 0));
      window.Effekter?.konfetti(p.x, p.y);
      if (t.navn === "giraffen") pynt.hop(giraf, 0.5);
    }
  }
  if (højde > bedsteNu + 0.01) { bedsteNu = højde; rekord.sæt(`★ Bedste: ${bedsteNu.toFixed(1).replace(".", ",")}`); gem("vakletaarnet-bedste", bedsteNu); }
  // kameraet følger tårnets top
  motor.styr.mål.y = Math.max(2, Math.min(højde * 0.6 + 1, 9));
}

// ---------- Gem tårnet, så det står der igen næste gang ----------
function gemTårn() {
  gem("vakletaarnet", klodser.map(k => {
    const t = k.krop.translation(), r = k.krop.rotation();
    return { type: k.type, p: [t.x, t.y, t.z].map(n => +n.toFixed(3)), q: [r.x, r.y, r.z, r.w].map(n => +n.toFixed(4)) };
  }));
}
function hentTårn() {
  for (const g of hent("vakletaarnet", []) || []) {
    if (!KLODSER[g.type]) continue;
    const mesh = lavKlodsMesh(g.type, FARVER[farveNr++ % FARVER.length]);
    scene.add(mesh);
    const krop = verden.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(...g.p).setRotation({ x: g.q[0], y: g.q[1], z: g.q[2], w: g.q[3] }).setCanSleep(true).setAngularDamping(0.3));
    for (const k of lavKollidere(RAPIER, g.type)) verden.createCollider(k, krop);
    const klods = { type: g.type, mesh, krop, sidsteFart: 0, født: -10 };
    klodser.push(klods);
    synk(klods);
  }
}

// ---------- Knapperne ----------
const ui = lavUI({ titel: "Vakletårnet", farve: "#f28c38", tint: "#fff0e3", motor });
const rekord = ui.chip("");
bedsteNu = hent("vakletaarnet-bedste", 0) || 0;
rekord.sæt(`★ Bedste: ${bedsteNu.toFixed(1).replace(".", ",")}`);
const ikoner = Object.keys(KLODSER).map((type, i) => {
  const m = lavKlodsMesh(type, FARVER[[0, 4, 2, 3, 0][i]]);
  return { id: type, navn: KLODSER[type].navn, ikon: lavIkon(motor.renderer, m) };
});
ui.værktøjer(ikoner, "terning", (id, trykket) => { valgt = id; if (trykket) Lyd.vælg(); });
ui.lilleKnap({ ikon: "viske", tekst: "Ryd op" }, rydOp);
ui.lilleKnap({ ikon: "fortryd", tekst: "Fortryd" }, fortryd);
ui.storKnap({ tekst: "Puf!", ikon: "hånd", baggrund: "#f28c38", skygge: "#b85f17" }, puf);

// ---------- Hvert billede: fysik, synk billeder, lyde og måler ----------
let rest = 0, målerTid = 0;
motor.påBillede((dt, tid) => {
  rest = Math.min(rest + dt, 4 / 60);
  while (rest >= 1 / 60) { verden.step(); rest -= 1 / 60; }
  for (const k of [...klodser]) {
    synk(k);
    const v = k.krop.linvel(), fart = Math.hypot(v.x, v.y, v.z);
    if (k.sidsteFart - fart > 3.2) {                          // klodsen stødte hårdt ind i noget
      Lyd.hak("træ");
      if (k.mesh.position.y < 0.6) pynt.støv(k.mesh.position.clone(), { antal: 5, farve: "#f3e6c8", str: 0.3 });
    }
    k.sidsteFart = fart;
    if (k.mesh.position.y < -12) fjernKlods(k, false);       // faldt ud over kanten af gulvet
  }
  if (bold) {
    const t = bold.krop.translation(), r = bold.krop.rotation();
    bold.mesh.position.set(t.x, t.y, t.z); bold.mesh.quaternion.set(r.x, r.y, r.z, r.w);
    bold.tid += dt;
    if (bold.tid > 4) {                                       // bolden forsvinder igen efter lidt tid
      verden.removeRigidBody(bold.krop); pynt.hopUd(bold.mesh); bold = null;
      setTimeout(gemTårn, 1500);
    }
  }
  // giraffen nikker lidt med hovedet
  giraf.userData.hoved.rotation.z = Math.sin(tid * 1.3) * 0.08;
  målerTid += dt;
  if (målerTid > 0.15) { målerTid = 0; opdaterMåler(); }
});

hentTårn();
motor.start();
henter.classList.add("væk");
window.vakletaarnetKlar = true;
