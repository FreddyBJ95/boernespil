// ===== Bondegården — byg en gård, og se dyrene flytte ind og bruge det, du har bygget =====
// Ænderne vil have en andedam, grisene vil have mudder, køerne vil have hø, hønsene vil have en stald,
// fårene vil have et hegn og kaninerne vil have træer. Tryk på "Kald dyr", så kommer de.
// Glade dyr giver hjerter. Tryk på et dyr for at sige hej.
import * as THREE from "../byg-faelles/three.js";
import * as Lyd from "../broekraft/lyd.js";
import { lavMotor } from "../byg-faelles/motor.js";
import { lavUI, lavIkon, gem, hent, svg } from "../byg-faelles/ui.js";
import { lavPynt } from "../byg-faelles/pynt.js";
import { lavBræt, lavØ, lavSpøgelse, træ, blomst, skyer } from "../byg-faelles/braet.js";
import { frø, figur, del } from "../byg-faelles/klods.js";
import { lavDyr } from "../byg-faelles/dyr.js";
import { lavHegn, lavStald, lavDam, lavMudder, lavHø, mønster } from "./gaard.js";

// ---------- Motor og ø ----------
const B = 14, D = 12;
const motor = lavMotor({ canvas: document.getElementById("scene"), mål: [0, 0, 0.6], afstand: 19.5, drej: 0.7, hæld: 0.9, skyggeStr: 10, maxAfstand: 32 });
const { scene } = motor;
const pynt = lavPynt(motor);
const bræt = lavBræt(B, D);
const { nøgle, inde } = bræt;
const ø = lavØ(bræt);
scene.add(ø);
skyer(motor, { antal: 7, radius: 24, højde: [5, 9] });
const spøgelse = lavSpøgelse(scene);
const RET = { ø: [1, 0], v: [-1, 0], s: [0, 1], n: [0, -1] };

// ---------- Hvad står der i felterne? ----------
// felt: { type: "hegn" | "dam" | "mudder" | "hø" | "træ" | "stald", mesh, antal (hø), stald (nøglen til staldens hjørne) }
const felter = new Map();
const staldListe = new Map();                                   // hjørnets nøgle → { i, j, mesh }
const blomster = new Map();
const hentF = (i, j) => felter.get(nøgle(i, j));
const er = (i, j, type) => hentF(i, j)?.type === type;

// ---------- Byg og tegn felterne ----------
function tegnFelt(i, j) {
  const f = hentF(i, j);
  if (!f || f.type === "stald") return;
  if (f.mesh) scene.remove(f.mesh);
  const naboer = Object.keys(RET).filter(r => er(i + RET[r][0], j + RET[r][1], f.type));
  if (f.type === "hegn") f.mesh = lavHegn(naboer);
  if (f.type === "dam") f.mesh = lavDam(Object.keys(RET).filter(r => !naboer.includes(r)), i * 7 + j * 3);
  if (f.type === "mudder") f.mesh = lavMudder(i + j);
  if (f.type === "hø") f.mesh = lavHø(f.antal);
  if (f.type === "træ") f.mesh = træ(0.85 + ((i * 3 + j) % 3) * 0.1);
  f.mesh.position.copy(bræt.midt(i, j));
  if (f.type === "træ") f.mesh.rotation.y = (i * 5 + j) * 0.6;
  scene.add(f.mesh);
}
function tegnOmkring(i, j) {
  tegnFelt(i, j);
  for (const [dx, dz] of Object.values(RET)) tegnFelt(i + dx, j + dz);
}
const fri = (i, j) => inde(i, j) && !felter.has(nøgle(i, j));
function kanBygge(i, j, type) {
  if (type === "stald") return [[0, 0], [1, 0], [0, 1], [1, 1]].every(([a, b]) => fri(i + a, j + b));
  if (type === "hø") return fri(i, j) || (er(i, j, "hø") && hentF(i, j).antal < 2);
  return fri(i, j);
}
function byg(i, j, type, stille = false) {
  if (!kanBygge(i, j, type)) return false;
  if (type === "stald") {
    const mesh = lavStald();
    mesh.position.copy(bræt.midt(i, j)).add(new THREE.Vector3(0.5, 0, 0.5));
    scene.add(mesh);
    const k = nøgle(i, j);
    staldListe.set(k, { i, j, mesh });
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { felter.set(nøgle(i + a, j + b), { type: "stald", stald: k }); fjernBlomst(nøgle(i + a, j + b)); }
    if (!stille) { pynt.hopInd(mesh); Lyd.sæt("træ"); pynt.støv(mesh.position.clone(), { antal: 12, farve: "#f3e6c8", kraft: 2.5 }); }
  } else if (type === "hø" && er(i, j, "hø")) {
    hentF(i, j).antal++;
    tegnFelt(i, j);
    if (!stille) { pynt.hopInd(hentF(i, j).mesh, { fra: 0.7 }); Lyd.sæt("græs"); }
  } else {
    felter.set(nøgle(i, j), { type, mesh: null, antal: 1 });
    fjernBlomst(nøgle(i, j));
    tegnOmkring(i, j);
    if (!stille) {
      pynt.hopInd(hentF(i, j).mesh, { fra: type === "dam" || type === "mudder" ? 0.6 : 0.01 });
      if (type === "dam") { Lyd.plask(); pynt.sprøjt(bræt.midt(i, j, 0.1), { antal: 8 }); }
      else if (type === "mudder") Lyd.blub();
      else Lyd.sæt(type === "hegn" || type === "træ" ? "træ" : "græs");
    }
  }
  if (!stille) gemSnart();
  return true;
}
function fjern(i, j) {
  const f = hentF(i, j);
  if (!f) return false;
  if (f.type === "stald") {
    const s = staldListe.get(f.stald);
    pynt.hopUd(s.mesh);
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) felter.delete(nøgle(s.i + a, s.j + b));
    staldListe.delete(f.stald);
  } else if (f.type === "hø" && f.antal > 1) {
    f.antal--; tegnFelt(i, j);
  } else {
    felter.delete(nøgle(i, j));
    pynt.hopUd(f.mesh);
    tegnOmkring(i, j);
  }
  Lyd.knus("græs");
  pynt.støv(bræt.midt(i, j, 0.2), { antal: 7, farve: "#f3e6c8" });
  gemSnart();
  return true;
}
function fjernBlomst(k) { const b = blomster.get(k); if (b) { scene.remove(b); blomster.delete(k); } }

// ---------- Dyrene ----------
// ønske = hvad dyret helst vil være ved · hvor mange der kan bo her for hvert af dem
const ARTER = {
  and: { ønske: "dam", navn: "Ænderne", ting: "en andedam", pr: n => Math.min(4, Math.ceil(n / 2)), skala: 0.48, svømmer: true },
  gris: { ønske: "mudder", navn: "Grisene", ting: "mudder", pr: n => Math.min(3, Math.ceil(n / 2)), skala: 0.5 },
  ko: { ønske: "hø", navn: "Køerne", ting: "hø", pr: n => Math.min(3, n), skala: 0.5 },
  hone: { ønske: "stald", navn: "Hønsene", ting: "en stald", pr: n => Math.min(4, n / 2), skala: 0.48 },
  faar: { ønske: "hegn", navn: "Fårene", ting: "et hegn", pr: n => Math.min(4, Math.floor(n / 4)), skala: 0.5 },
  kanin: { ønske: "træ", navn: "Kaninerne", ting: "træer", pr: n => Math.min(3, Math.ceil(n / 2)), skala: 0.48 },
};
const dyr = [];                                               // { art, d (krop), x, z, mål, vent, glad, hjerteTid }
let hjerter = hent("bondegaarden-hjerter", 0) || 0;

const blokerer = (i, j, art) => {
  if (!inde(i, j)) return true;
  const t = hentF(i, j)?.type;
  if (t === "dam") return !ARTER[art].svømmer && art !== "and";
  return t === "hegn" || t === "stald" || t === "hø" || t === "træ";
};
// Felter tæt på det dyret ønsker sig (for ænder og grise: selve dammen/mudderet)
function ønskeFelter(art) {
  const ønske = ARTER[art].ønske, liste = [];
  for (const [k, f] of felter) {
    if (f.type !== ønske) continue;
    const [i, j] = k.split(",").map(Number);
    if (ønske === "dam" || ønske === "mudder") liste.push([i, j]);
    else for (const [dx, dz] of [...Object.values(RET), [1, 1], [-1, -1], [1, -1], [-1, 1]]) if (!blokerer(i + dx, j + dz, art)) liste.push([i + dx, j + dz]);
  }
  return liste;
}
function antalØnsker(art) {
  const ønske = ARTER[art].ønske;
  if (ønske === "stald") return staldListe.size * 2;
  let n = 0;
  for (const f of felter.values()) if (f.type === ønske) n += f.type === "hø" ? f.antal : 1;
  return n;
}
function nytMål(a) {
  const ønsker = ønskeFelter(a.art);
  let i, j;
  if (ønsker.length && Math.random() < 0.75) [i, j] = ønsker[Math.floor(Math.random() * ønsker.length)];
  else { i = Math.floor(a.x - bræt.x0 + (Math.random() - 0.5) * 6); j = Math.floor(a.z - bræt.z0 + (Math.random() - 0.5) * 6); }
  if (blokerer(i, j, a.art)) return;
  if (a.art === "and" && !er(i, j, "dam") && ønsker.length) return;   // ænderne bliver helst i dammen
  a.mål = { x: bræt.x0 + i + 0.2 + Math.random() * 0.6, z: bræt.z0 + j + 0.2 + Math.random() * 0.6 };
}
function nytDyr(art, kommerGående = false) {
  const d = lavDyr(art, ARTER[art].skala);
  scene.add(d.krop);
  const a = { art, d, x: 0, z: 0, mål: null, vent: Math.random() * 2, hjerteTid: 3 + Math.random() * 4, glad: false };
  // nye dyr kommer gående ind fra kanten af øen; gamle dyr står allerede ved det, de kan lide
  const ønsker = ønskeFelter(art);
  if (kommerGående) {
    const side = Math.floor(Math.random() * 4), t = Math.random();
    a.x = side < 2 ? bræt.x0 + t * B : (side === 2 ? bræt.x0 + 0.3 : bræt.x0 + B - 0.3);
    a.z = side >= 2 ? bræt.z0 + t * D : (side === 0 ? bræt.z0 + 0.3 : bræt.z0 + D - 0.3);
    if (blokerer(Math.floor(a.x - bræt.x0), Math.floor(a.z - bræt.z0), art)) { a.x = bræt.x0 + B / 2; a.z = bræt.z0 + D - 0.3; }
  } else if (ønsker.length) {
    const [i, j] = ønsker[Math.floor(Math.random() * ønsker.length)];
    a.x = bræt.x0 + i + 0.5; a.z = bræt.z0 + j + 0.5;
  } else { a.x = (Math.random() - 0.5) * 4; a.z = (Math.random() - 0.5) * 4; }
  d.krop.position.set(a.x, 0, a.z);
  d.krop.rotation.y = Math.random() * 6;
  dyr.push(a);
  if (kommerGående) { a.vent = 0; nytMål(a); }
  else pynt.hopInd(d.krop);
  return a;
}

// "Kald dyr": de dyr, der er plads til, kommer gående. Er der ikke plads, får man et tip
function kaldDyr() {
  Lyd.klar();
  window.Effekter?.ding();
  setTimeout(() => window.Effekter?.ding(), 220);
  klokke.classList.remove("puls"); void klokke.offsetWidth; klokke.classList.add("puls"); setTimeout(() => klokke.classList.remove("puls"), 1300);
  const kommer = [];
  for (const art of Object.keys(ARTER)) {
    const plads = Math.floor(ARTER[art].pr(antalØnsker(art))) - dyr.filter(a => a.art === art).length;
    for (let n = 0; n < plads && dyr.length + kommer.length < 22; n++) kommer.push(art);
  }
  if (!kommer.length) {
    const mangler = Object.keys(ARTER).filter(art => ARTER[art].pr(antalØnsker(art)) < 1);
    const art = mangler[Math.floor(Math.random() * mangler.length)];
    ui.sig(art ? `${ARTER[art].navn} vil gerne have ${ARTER[art].ting}!` : "Alle dyrene bor her allerede!");
    return;
  }
  kommer.forEach((art, n) => setTimeout(() => { const a = nytDyr(art, true); a.d.sig(6); opdaterTal(); gemDyr(); }, 400 + n * 450));
  ui.sig(kommer.length === 1 ? "Et dyr kommer!" : `${kommer.length} dyr kommer!`);
}
function giHjerte(a) {
  hjerter++;
  pynt.hjerte(a.d.krop.position.clone().add(new THREE.Vector3(0, 0.9, 0)), 0.5);
  opdaterTal();
  gem("bondegaarden-hjerter", hjerter);
}

// Hvert billede: dyrene går hen mod deres mål, og er de der, hvor de gerne vil være, bliver de glade
function opdaterDyr(dt) {
  for (const a of dyr) {
    let fart = 0;
    const i = Math.floor(a.x - bræt.x0), j = Math.floor(a.z - bræt.z0);
    const iDam = er(i, j, "dam"), iMudder = er(i, j, "mudder");
    if (a.mål) {
      const dx = a.mål.x - a.x, dz = a.mål.z - a.z, l = Math.hypot(dx, dz);
      if (l < 0.06) { a.mål = null; a.vent = 2 + Math.random() * 4; }
      else {
        const v = Math.min(l, (a.d.def.fart || 1) * 0.55 * dt);
        const nx = a.x + dx / l * v, nz = a.z + dz / l * v;
        const ni = Math.floor(nx - bræt.x0), nj = Math.floor(nz - bræt.z0);
        if ((ni !== i || nj !== j) && blokerer(ni, nj, a.art)) { a.mål = null; a.vent = 0.3; }
        else {
          a.x = nx; a.z = nz; fart = v / dt;
          const yaw = Math.atan2(dx, dz);
          let dy = yaw - a.d.krop.rotation.y;
          dy = ((dy + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
          a.d.krop.rotation.y += dy * Math.min(1, dt * 8);
        }
      }
    } else {
      a.vent -= dt;
      if (a.vent <= 0) nytMål(a);
    }
    // glad, når den står ved det, den ønsker sig
    const ønske = ARTER[a.art].ønske;
    a.glad = ønske === "dam" ? iDam : ønske === "mudder" ? iMudder
      : ønskeFelter(a.art).some(([fi, fj]) => fi === i && fj === j);
    if (a.glad && !a.mål) {
      a.hjerteTid -= dt;
      if (a.hjerteTid <= 0) { a.hjerteTid = 6 + Math.random() * 6; giHjerte(a); if (Math.random() < 0.5) a.d.sig(8); }
    }
    // grisen ruller sig i mudderet, anden duver i vandet
    const vugge = iMudder && a.art === "gris" && !a.mål ? Math.sin(motor.tid * 6) * 0.25 : 0;
    a.d.krop.position.set(a.x, iDam ? -0.02 + Math.sin(motor.tid * 2 + a.x) * 0.02 : (iMudder ? 0.03 : 0), a.z);
    a.d.krop.rotation.z = vugge;
    a.d.animer(dt, iDam ? 0 : fart);
  }
}

// ---------- Fingeren ----------
let værktøj = "hegn", tegner = null, trykPåDyr = null;
const klikbare = () => [ø, ...[...felter.values()].map(f => f.mesh), ...[...staldListe.values()].map(s => s.mesh)].filter(Boolean);
function feltUnder(x, y) {
  const r = motor.ramTing(x, y, klikbare());
  if (!r) return bræt.felt(motor.ramPlan(x, y, 0));
  const n = r.face ? r.face.normal.clone().transformDirection(r.object.matrixWorld) : new THREE.Vector3(0, 1, 0);
  return bræt.felt(r.point.clone().addScaledVector(n, -0.05));
}
function dyrUnder(x, y) {
  const r = motor.ramTing(x, y, dyr.map(a => a.d.krop));
  if (!r) return null;
  return dyr.find(a => { let o = r.object; while (o) { if (o === a.d.krop) return true; o = o.parent; } return false; }) || null;
}
function visSpøgelse(fe) {
  if (!fe) { spøgelse.skjul(); return; }
  if (værktøj === "fjern") { spøgelse.vis(bræt.midt(fe.i, fe.j), 1, 0.12, 1, felter.has(nøgle(fe.i, fe.j))); return; }
  const ok = kanBygge(fe.i, fe.j, værktøj);
  if (værktøj === "stald") spøgelse.vis(bræt.midt(fe.i, fe.j).add(new THREE.Vector3(0.5, 0, 0.5)), 2, 1.4, 2, ok);
  else spøgelse.vis(bræt.midt(fe.i, fe.j), 1, værktøj === "hegn" ? 0.8 : værktøj === "træ" ? 1.6 : værktøj === "hø" ? 0.6 : 0.1, 1, ok);
}
function brug(fe) {
  if (!fe) return;
  if (værktøj === "fjern") fjern(fe.i, fe.j); else byg(fe.i, fe.j, værktøj);
}
motor.på("ned", p => {
  Lyd.klar();
  trykPåDyr = dyrUnder(p.x, p.y);
  if (trykPåDyr) return;
  const fe = feltUnder(p.x, p.y);
  visSpøgelse(fe);
  if (!fe) return;
  tegner = { sidste: fe };
  brug(fe);
});
motor.på("flyt", p => {
  if (trykPåDyr) return;
  const fe = feltUnder(p.x, p.y);
  visSpøgelse(fe);
  if (!tegner || !fe || værktøj === "stald" || værktøj === "hø") return;   // stalden og hø sættes ét ad gangen
  let { i, j } = tegner.sidste;
  for (let sikker = 0; (i !== fe.i || j !== fe.j) && sikker < 30; sikker++) {
    if (Math.abs(fe.i - i) >= Math.abs(fe.j - j)) i += Math.sign(fe.i - i); else j += Math.sign(fe.j - j);
    brug({ i, j });
  }
  tegner.sidste = fe;
});
motor.på("svæv", p => visSpøgelse(feltUnder(p.x, p.y)));
motor.på("afbryd", () => { tegner = null; trykPåDyr = null; spøgelse.skjul(); });
motor.på("op", p => {
  if (trykPåDyr && p.tryk) { trykPåDyr.d.hop(); trykPåDyr.d.sig(); giHjerte(trykPåDyr); }
  trykPåDyr = null; tegner = null;
  if (!matchMedia("(hover: hover)").matches) spøgelse.skjul();
});

// ---------- Gem og hent ----------
let gemTimer = 0;
function gemSnart() {
  clearTimeout(gemTimer);
  gemTimer = setTimeout(() => {
    const liste = [];
    for (const [k, f] of felter) if (f.type !== "stald") liste.push([...k.split(",").map(Number), f.type, f.antal]);
    gem("bondegaarden", { felter: liste, stalde: [...staldListe.values()].map(s => [s.i, s.j]) });
  }, 400);
}
function gemDyr() { gem("bondegaarden-dyr", dyr.map(a => a.art)); }
function startGård() {
  const felter = [];
  // en fold med hegn, hvor fårene kan gå
  for (let i = 1; i <= 6; i++) felter.push([i, 1, "hegn"], [i, 6, "hegn"]);
  for (let j = 2; j <= 5; j++) { felter.push([1, j, "hegn"]); if (j !== 3 && j !== 4) felter.push([6, j, "hegn"]); }
  felter.push([2, 2, "hø", 2], [3, 2, "hø", 1], [4, 4, "mudder"], [5, 4, "mudder"], [4, 5, "mudder"]);
  for (const [i, j] of [[10, 7], [11, 7], [10, 8], [11, 8], [12, 8], [11, 9], [10, 9]]) felter.push([i, j, "dam"]);
  felter.push([0, 9, "træ"], [5, 10, "træ"], [13, 4, "træ"], [8, 11, "træ"], [13, 11, "træ"]);
  return { felter, stalde: [[9, 1]] };
}
function hentGård() {
  const data = hent("bondegaarden") || startGård();
  for (const [i, j] of data.stalde || []) byg(i, j, "stald", true);
  for (const [i, j, type, antal] of data.felter || []) {
    if (!inde(i, j) || felter.has(nøgle(i, j))) continue;
    felter.set(nøgle(i, j), { type, mesh: null, antal: Math.min(2, antal || 1) });
  }
  for (const k of felter.keys()) { const [i, j] = k.split(",").map(Number); tegnFelt(i, j); }
  // blomster på nogle af de tomme felter
  const r = frø(3), farver = ["#ff5a5a", "#ffd23f", "#ff8ad1", "#ffffff", "#9b5de5"];
  for (let i = 0; i < B; i++) for (let j = 0; j < D; j++) {
    if (r() > 0.14 || felter.has(nøgle(i, j))) continue;
    const b = blomst(farver[Math.floor(r() * farver.length)]);
    b.position.copy(bræt.midt(i, j)).add(new THREE.Vector3((r() - 0.5) * 0.6, 0, (r() - 0.5) * 0.6));
    scene.add(b); blomster.set(nøgle(i, j), b);
  }
  const arter = hent("bondegaarden-dyr") || ["hone", "hone", "and", "and", "gris", "ko", "faar"];
  for (const art of arter) if (ARTER[art]) nytDyr(art);
}

// ---------- Knapperne ----------
const ui = lavUI({ titel: "Bondegården", farve: "#c8433a", tint: "#fdecea", motor });
const antalChip = ui.chip(""), hjerteChip = ui.chip("");
function opdaterTal() {
  antalChip.sæt(`${dyr.length} dyr bor her`);
  hjerteChip.sæt(`${svg("hjerte", 24, "#e8336f")}<span>${hjerter}</span>`);
}
function mini(type) {
  if (type === "hegn") { const g = new THREE.Group(); for (const [x, n] of [[-1, ["ø"]], [0, ["ø", "v"]], [1, ["v"]]]) { const h = lavHegn(n); h.position.x = x; g.add(h); } return g; }
  if (type === "stald") return lavStald();
  if (type === "dam") { const g = lavDam(["ø", "v", "s", "n"], 0); g.add(figur([del(0.3, 0.2, 0.36, 0, 0.05, 0, "#ffd23f"), del(0.2, 0.2, 0.2, 0, 0.22, 0.15, "#ffd23f"), del(0.1, 0.06, 0.1, 0, 0.28, 0.28, "#f28c38")])); return g; }
  if (type === "mudder") return lavMudder(1);
  if (type === "hø") return lavHø(1);
  if (type === "træ") return træ(0.9);
  return null;
}
const VÆRKTØJER = [["hegn", "Hegn"], ["stald", "Stald"], ["dam", "Andedam"], ["mudder", "Mudder"], ["hø", "Hø"], ["træ", "Træ"], ["fjern", "Fjern"]];
ui.værktøjer(VÆRKTØJER.map(([id, navn]) => {
  const m = mini(id);
  return { id, navn, ikon: m ? lavIkon(motor.renderer, m) : null, svg: m ? null : "viske" };
}), "hegn", (id, trykket) => { værktøj = id; if (trykket) Lyd.vælg(); });
const klokke = ui.storKnap({ tekst: "Kald dyr", ikon: "klokke", baggrund: "#ffc629", skygge: "#c99400", tekstfarve: "#1a1033" }, kaldDyr);

// ---------- Hvert billede ----------
const vandTekstur = mønster("vand");
motor.påBillede(dt => {
  vandTekstur.offset.x += dt * 0.05;
  opdaterDyr(dt);
});

hentGård();
opdaterTal();
motor.start();
document.getElementById("henter").classList.add("væk");
window.bondegaardenKlar = true;
