// ===== Raketværkstedet — byg en raket af store dele, og flyv til Månen, Mars eller Saturn =====
// Tryk på en del for at sætte den øverst på raketten. Raketten skal have en motor og mindst én tank.
// Jo flere tanke og boostere, jo længere kan den flyve. Tryk på Afsted! og se den lette.
import * as THREE from "../byg-faelles/three.js";
import * as Lyd from "../broekraft/lyd.js";
import { lavMotor } from "../byg-faelles/motor.js";
import { lavUI, lavIkon, gem, hent, svg } from "../byg-faelles/ui.js";
import { lavPynt } from "../byg-faelles/pynt.js";
import { lavBræt, lavØ, træ } from "../byg-faelles/braet.js";
import { DELE, lavDel, lavFlamme, lavRampe, PLANETER, lavPlanet, lavLandingsFlag } from "./dele.js";

// ---------- Motor, ø, rampe og stjerner ----------
const START = { mål: [0.6, 2.6, 0], afstand: 14, drej: 0.78, hæld: 0.32 };
const motor = lavMotor({ canvas: document.getElementById("scene"), ...START, minHæld: 0.05, maxHæld: 1.2, maxAfstand: 30, skyggeStr: 7 });
const { scene } = motor;
motor.himmellys.color.set("#d8d0ff");
motor.himmellys.intensity = 1.1;
const pynt = lavPynt(motor);
const værksted = new THREE.Group();
const bræt = lavBræt(9, 9);
værksted.add(lavØ(bræt, { tykkelse: 1.4 }));
const rampe = lavRampe();
værksted.add(rampe);
for (const [x, z] of [[3.4, -3.4], [-3.4, 3.4], [3.6, 3.0]]) { const t = træ(0.9); t.position.set(x, 0, z); værksted.add(t); }
scene.add(værksted);

// stjernerne er små prikker langt ude, som altid står samme sted
const stjernePos = [];
for (let n = 0; n < 700; n++) {
  const v = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.9 - 0.15, Math.random() - 0.5).normalize().multiplyScalar(160);
  stjernePos.push(v.x, v.y, v.z);
}
const stjerneGeo = new THREE.BufferGeometry();
stjerneGeo.setAttribute("position", new THREE.Float32BufferAttribute(stjernePos, 3));
const stjerneMat = new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0.85, fog: false });
const stjerner = new THREE.Points(stjerneGeo, stjerneMat);
stjerner.onBeforeRender = (_r, _s, k) => stjerner.position.copy(k.position);
scene.add(stjerner);

// ---------- Raketten: en stak dele oven på rampen ----------
const raket = new THREE.Group();
raket.position.y = 0.3;
scene.add(raket);
const flamme = lavFlamme();
raket.add(flamme);
let dele = [];                                              // delene nedefra og op: [{ type, mesh, mål }]
const historie = [];                                        // i den rækkefølge de blev sat på (til fortryd)
const vend = () => motor.styr.drej;                         // vinduet kigger mod kameraet
const højde = () => dele.reduce((h, d) => h + DELE[d.type].højde, 0);
const brændstof = () => dele.reduce((n, d) => n + DELE[d.type].brændstof, 0);
const harMotor = () => dele.some(d => d.type === "motor");
const faldende = new Set();

// hvor i stakken en ny del skal sidde: motoren altid nederst, spidsen altid øverst, resten lige under spidsen
function plads(type) {
  if (type === "motor") return 0;
  if (type !== "spids" && dele.length && dele[dele.length - 1].type === "spids") return dele.length - 1;
  return dele.length;
}
// giv hver del sin højde i stakken (delene glider selv derhen i hvert billede)
function stabl() {
  let y = 0;
  for (const d of dele) { d.mål = y; y += DELE[d.type].højde; }
  if (tilstand === "værksted") kameraTilRaket();
}
// kameraet kigger på midten af raketten og går lidt tilbage, når den bliver høj
const rakethøjde = () => Math.max(4, højde());
const kameraAfstand = () => Math.max(START.afstand, rakethøjde() * 1.5 + 5);
function kameraTilRaket() {
  motor.styr.mål.y = Math.max(START.mål[1], 0.3 + rakethøjde() * 0.5);
  motor.styr.afstand = kameraAfstand();
}
function tilføj(type, stille = false) {
  if (tilstand !== "værksted") return;
  Lyd.klar();
  if (højde() + DELE[type].højde > 9.5) { ui.sig("Raketten er høj nok!"); Lyd.vælg(); return; }
  const n = plads(type), d = { type, mesh: lavDel(type, vend()), mål: 0, v: 0 };
  raket.add(d.mesh);
  dele.splice(n, 0, d);
  historie.push(d);
  stabl();
  if (stille) d.mesh.position.y = d.mål;
  else if (n === dele.length - 1) { d.mesh.position.y = d.mål + 3; faldende.add(d); }   // øverst: den falder ned ovenfra
  else { d.mesh.position.y = d.mål; pynt.hopInd(d.mesh); Lyd.sæt("metal"); }            // inde i stakken: den popper frem
  opdaterRejse();
  if (!stille) gemRaket();
}
function fortryd() {
  if (tilstand !== "værksted") return;
  Lyd.klar();
  const d = historie.pop();
  if (!d) return;
  dele.splice(dele.indexOf(d), 1);
  faldende.delete(d);
  stabl();
  pynt.hopUd(d.mesh);
  Lyd.vælg();
  opdaterRejse(); gemRaket();
}
function nyRaket() {
  if (tilstand !== "værksted" || !dele.length) return;
  Lyd.klar();
  dele.forEach((d, n) => setTimeout(() => pynt.hopUd(d.mesh), n * 60));
  dele = []; historie.length = 0; faldende.clear();
  kameraTilRaket();
  Lyd.puf();
  opdaterRejse(); gemRaket();
}
function gemRaket() { gem("raketvaerkstedet", dele.map(d => d.type)); }

// ---------- Rejsepanelet: hvor langt kan raketten flyve? ----------
let besøgt = new Set(hent("raketvaerkstedet-besogt", []) || []);
const rejse = document.createElement("div");
rejse.className = "rejse";
document.body.append(rejse);
function målPlanet() {
  const b = brændstof();
  return [...PLANETER].reverse().find(p => b >= p.brændstof) || null;
}
function opdaterRejse() {
  const mål = harMotor() ? målPlanet() : null, b = brændstof();
  rejse.innerHTML = PLANETER.map(p => {
    const nu = mål === p, kan = b >= p.brændstof;
    const mærke = besøgt.has(p.id) ? svg("flueben", 16, "#fff") : nu ? svg("stjerne", 16, "#1a1033") : kan ? "" : svg("lås", 15, "#fff");
    const tekst = `${p.brændstof} ${p.brændstof === 1 ? "tank" : "tanke"}`;
    return `<div class="planet${nu ? " nu" : ""}${kan ? "" : " lås"}${besøgt.has(p.id) ? " ok" : ""}">
      <div class="kugle" style="background:${p.knap}">${p.ring ? '<span class="ring"></span>' : ""}${mærke ? `<i>${mærke}</i>` : ""}</div>
      <b>${p.navn}</b><small>${tekst}</small></div>`;
  }).join("");
  afsted.classList.toggle("puls", !!mål && tilstand === "værksted");
}

// ---------- Afsted! Nedtælling, opsendelse, rejsen og landingen ----------
let tilstand = "værksted", tid = 0, fart = 0, planet = null, planetMesh = null, landingsFlag = null;
const tæl = document.createElement("div");
tæl.className = "nedtaelling";
document.body.append(tæl);
function vis(tekst) { tæl.textContent = tekst; tæl.classList.remove("vis"); void tæl.offsetWidth; tæl.classList.add("vis"); }

function trykAfsted() {
  Lyd.klar();
  if (tilstand === "landet") { hjem(); return; }
  if (tilstand !== "værksted") return;
  if (!dele.length) { ui.sig("Byg en raket først!"); return; }
  if (!harMotor()) { ui.sig("Raketten mangler en motor!"); blink("motor"); return; }
  if (!brændstof()) { ui.sig("Raketten skal have en tank!"); blink("tank"); return; }
  planet = målPlanet();
  tilstand = "nedtælling"; tid = 0;
  ui.rod.classList.add("flyver");
  afsted.classList.remove("puls");
  [3, 2, 1].forEach((n, k) => setTimeout(() => { vis(String(n)); Lyd.nedtælling(n); }, k * 1000));
  setTimeout(() => { vis("Afsted!"); Lyd.missilStart(); tilstand = "op"; tid = 0; fart = 0; }, 3000);
}
function blink(type) {
  const k = ui.bakke.querySelector(`[aria-label="${DELE[type].navn}"]`);
  if (!k) return;
  k.classList.remove("blink"); void k.offsetWidth; k.classList.add("blink");
}
function landet() {
  tilstand = "landet";
  Lyd.land();
  pynt.støv(new THREE.Vector3(0, 0.1, 0), { antal: 16, farve: planet.plet, kraft: 2.4, str: 0.6 });
  setTimeout(() => {
    landingsFlag = lavLandingsFlag();
    landingsFlag.position.set(Math.cos(vend()) * 1.6, 0, -Math.sin(vend()) * 1.6);
    scene.add(landingsFlag);
    pynt.hopInd(landingsFlag);
    window.Effekter?.fanfare();
    const p = motor.tilSkærm(new THREE.Vector3(0, højde() * 0.6, 0));
    window.Effekter?.konfetti(p.x, p.y);
    ui.sig(`Du er landet på ${planet.navn}!`, 4000);
    besøgt.add(planet.id);
    gem("raketvaerkstedet-besogt", [...besøgt]);
    opdaterRejse();
    afsted.innerHTML = svg("hjem", 46) + "<span>Hjem</span>";
    afsted.setAttribute("aria-label", "Flyv hjem til værkstedet");
    afsted.classList.add("puls");
  }, 700);
}
function hjem() {
  window.Effekter?.flash();
  Lyd.flyv(true);
  ui.sig("Velkommen hjem!");
  tilstand = "værksted";
  if (planetMesh) scene.remove(planetMesh);
  if (landingsFlag) scene.remove(landingsFlag);
  planetMesh = landingsFlag = null;
  værksted.visible = true;
  raket.position.y = 0.3;
  flamme.visible = false;
  rampe.userData.arm.rotation.y = 0;
  motor.styr.hæld = START.hæld;
  motor.styr.mål.set(...START.mål);
  kameraTilRaket();
  document.body.classList.remove("rum", "planet");
  ui.rod.classList.remove("flyver");
  afsted.innerHTML = svg("flamme", 46) + "<span>Afsted!</span>";
  afsted.setAttribute("aria-label", "Send raketten afsted");
  opdaterRejse();
}

function opdaterFlyvning(dt) {
  tid += dt;
  const arm = rampe.userData.arm;
  if (tilstand === "nedtælling") {
    arm.rotation.y = Math.min(1.4, tid * 0.8);             // armen svinger væk fra raketten
    if (tid > 2) pynt.røg(new THREE.Vector3((Math.random() - 0.5), 0.4, (Math.random() - 0.5)), { str: 0.6, fart: 0.5, liv: 1.4 });
  }
  if (tilstand === "op") {
    fart += dt * (2 + tid * 3);
    raket.position.y += fart * dt;
    flamme.visible = true;
    flamme.scale.set(1 + Math.random() * 0.2, 1.2 + Math.random() * 0.6, 1 + Math.random() * 0.2);
    if (tid < 2.2) for (let n = 0; n < 3; n++) pynt.røg(new THREE.Vector3((Math.random() - 0.5) * 2.4, 0.4, (Math.random() - 0.5) * 2.4), { str: 0.9, fart: 0.8, liv: 2, spredning: 0.5 });
    pynt.røg(raket.position.clone().add(new THREE.Vector3(0, -0.6, 0)), { str: 0.5, fart: -1, liv: 1.1, farve: "#ffe0b0" });
    motor.styr.mål.y = raket.position.y + rakethøjde() * 0.5;
    motor.styr.afstand = kameraAfstand() + Math.min(6, tid * 1.5);
    if (tid > 1.2) document.body.classList.add("rum");
    if (raket.position.y > 48) {                            // ude i rummet: nu er vi fremme ved planeten
      tilstand = "ned"; tid = 0;
      værksted.visible = false;
      planetMesh = lavPlanet(planet);
      scene.add(planetMesh);
      document.body.classList.add("planet");
      raket.position.y = 26;
      motor.styr.mål.set(0, 26 + rakethøjde() * 0.5, 0);
      motor.styr.nu.mål.copy(motor.styr.mål);
      motor.styr.afstand = kameraAfstand() + 4; motor.styr.hæld = 0.25;
      vis(planet.navn);
    }
  }
  if (tilstand === "ned") {
    // raketten bremser med motoren og lander blødt på toppen af planeten
    const y = raket.position.y;
    raket.position.y = Math.max(0, y - Math.max(0.6, y * 0.9) * dt);
    flamme.visible = true;
    flamme.scale.set(0.8, 0.6 + Math.random() * 0.4, 0.8);
    motor.styr.mål.y = raket.position.y + rakethøjde() * 0.5;
    motor.styr.afstand = kameraAfstand() - 1 + raket.position.y * 0.2;
    motor.styr.hæld = 0.22 + (1 - raket.position.y / 26) * 0.12;
    if (raket.position.y <= 0) { flamme.visible = false; landet(); }
  }
}

// ---------- Fingeren: tryk på raketten eller rampen for at sætte den valgte del på ----------
let valgt = "tank";
motor.på("op", p => {
  if (!p.tryk || tilstand !== "værksted") return;
  const r = motor.ramTing(p.x, p.y, [raket, rampe]);
  if (r) tilføj(valgt);
});
motor.på("ned", () => Lyd.klar());

// ---------- Knapperne ----------
const ui = lavUI({ titel: "Raketværkstedet", farve: "#f28c38", tint: "#fff0e3", lodret: true, mørk: true, motor });
const RÆKKE = ["spids", "vindue", "tank", "vinger", "motor", "booster"];
ui.værktøjer(RÆKKE.map(type => ({ id: type, navn: DELE[type].navn, ikon: lavIkon(motor.renderer, lavDel(type, Math.PI / 4)) })), "tank",
  (id, trykket) => { valgt = id; if (trykket) tilføj(id); });
ui.lilleKnap({ ikon: "viske", tekst: "Ny raket", baggrund: "rgba(255,255,255,.9)" }, nyRaket);
ui.lilleKnap({ ikon: "fortryd", tekst: "Fjern den sidste del", baggrund: "rgba(255,255,255,.9)" }, fortryd);
const afsted = ui.storKnap({ tekst: "Afsted!", ikon: "flamme", baggrund: "#d93a2b", skygge: "#a12619" }, trykAfsted);

// ---------- Hvert billede ----------
motor.påBillede((dt, t) => {
  for (const d of dele) {                                   // nye dele falder ned med et lille hop, de andre glider på plads
    const m = d.mesh;
    if (faldende.has(d)) {
      d.v -= 22 * dt;
      m.position.y += d.v * dt;
      if (m.position.y > d.mål) continue;
      m.position.y = d.mål;
      if (d.v < -3) { d.v = -d.v * 0.25; Lyd.bank("metal"); pynt.støv(raket.position.clone().setY(d.mål + 0.3), { antal: 5, farve: "#ffffff", str: 0.25 }); }
      else { d.v = 0; faldende.delete(d); }
    } else m.position.y += (d.mål - m.position.y) * Math.min(1, dt * 12);
  }
  if (tilstand !== "værksted") opdaterFlyvning(dt);
  else raket.rotation.z = Math.sin(t * 1.3) * 0.004 * dele.length;   // raketten summer let, mens den venter
  stjerneMat.size = 2 + Math.sin(t * 2) * 0.3;
});

for (const type of hent("raketvaerkstedet", null) || ["motor", "vinger", "tank", "vindue", "spids"]) if (DELE[type]) tilføj(type, true);
opdaterRejse();
motor.start();
document.getElementById("henter").classList.add("væk");
window.raketvaerkstedetKlar = true;
