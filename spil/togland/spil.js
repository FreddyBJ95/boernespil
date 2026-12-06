// ===== Togland — læg skinner, byg broer, tunneler og stationer, og kør dyrene rundt med toget =====
// Træk fingeren hen over øen for at lægge skinner: de sætter sig selv sammen til lige stykker og sving.
// Over floden bliver de til en bro, og gennem et bjerg bliver de til en tunnel. Tryk på Kør!
import * as THREE from "../byg-faelles/three.js";
import * as Lyd from "../broekraft/lyd.js";
import { lavMotor } from "../byg-faelles/motor.js";
import { lavUI, lavIkon, gem, hent } from "../byg-faelles/ui.js";
import { lavPynt } from "../byg-faelles/pynt.js";
import { lavBræt, lavSpøgelse, skyer } from "../byg-faelles/braet.js";
import { frø } from "../byg-faelles/klods.js";
import { lavDyr } from "../byg-faelles/dyr.js";
import { RETNING, MODSAT, erModsat, lavSkinneMesh, perronPladser } from "./skinner.js";
import { B, D, FLOD, lavLand, lavBjerg, lavPortal, lavHus, træ, blomst } from "./land.js";
import { lavTog } from "./tog.js";

// ---------- Motor, ø og flod ----------
const motor = lavMotor({ canvas: document.getElementById("scene"), mål: [0, 0, 0.6], afstand: 21, drej: 0.62, hæld: 0.86, skyggeStr: 11, maxAfstand: 34 });
const { scene } = motor;
const pynt = lavPynt(motor);
const bræt = lavBræt(B, D);
const { nøgle, inde } = bræt;
const VAND = new Set(FLOD.map(([i, j]) => nøgle(i, j)));
const erVand = (i, j) => VAND.has(nøgle(i, j));
const land = lavLand(scene, bræt, erVand);
skyer(motor, { antal: 8, radius: 26, højde: [5, 10] });
const spøgelse = lavSpøgelse(scene);

// ---------- Hvad står der i felterne? ----------
const skinner = new Map();   // nøgle → { i, j, forb: [retninger], station: { side } | null, mesh }
const bjerge = new Map();    // nøgle → { i, j, niveau, mesh }
const ting = new Map();      // nøgle → { i, j, type: "træ" | "hus", variant, mesh }
const blomster = new Map();  // nøgle → mesh (bare pynt; forsvinder, når der bygges)
const ventende = new Map();  // stationens nøgle → [dyr, der venter på perronen]
const passagerer = [];       // { dyr, bil, plads }

const nabo = (i, j, r) => [i + RETNING[r][0], j + RETNING[r][1]];
const felt = (i, j) => skinner.get(nøgle(i, j)) || null;

// Perronen ligger i nabofeltet ved siden af stationen
function perronFelt(f) {
  if (!f.station) return null;
  const nordSyd = f.forb[0] === "n" || f.forb[0] === "s";
  return nordSyd ? [f.i + f.station.side, f.j] : [f.i, f.j + f.station.side];
}
function erPerron(i, j) {
  for (const f of skinner.values()) {
    const p = perronFelt(f);
    if (p && p[0] === i && p[1] === j) return true;
  }
  return false;
}
// Kan der bygges noget her? (type: "skinne", "station", "bjerg", "træ", "hus")
function kanBygge(i, j, type) {
  if (!inde(i, j)) return false;
  const k = nøgle(i, j);
  if (ting.has(k) || erPerron(i, j)) return false;
  if (type === "skinne") return true;
  if (type === "station") return !erVand(i, j) && !bjerge.has(k) && (!skinner.has(k) || !erSving(skinner.get(k)));
  if (type === "bjerg") return !erVand(i, j) && !skinner.get(k)?.station && (bjerge.get(k)?.niveau || 0) < 3;
  return !erVand(i, j) && !skinner.has(k) && !bjerge.has(k);
}
const erSving = f => f.forb.length === 2 && !erModsat(f.forb[0], f.forb[1]);

// ---------- Tegn et felt igen, når noget har ændret sig ----------
function bygSkinne(f) {
  if (f.mesh) scene.remove(f.mesh);
  // en station kan kun stå på et lige stykke
  if (f.station && erSving(f)) fjernStation(f);
  if (f.station) vælgPerronSide(f);
  f.mesh = lavSkinneMesh(f.forb, { bro: erVand(f.i, f.j), station: f.station });
  f.mesh.position.copy(bræt.midt(f.i, f.j));
  scene.add(f.mesh);
  stilVentende(f);
}
function vælgPerronSide(f) {
  const fri = side => { const gl = f.station.side; f.station.side = side; const p = perronFelt(f); f.station.side = gl;
    return inde(...p) && !erVand(...p) && !skinner.has(nøgle(...p)) && !ting.has(nøgle(...p)) && !bjerge.has(nøgle(...p)); };
  if (!fri(f.station.side) && fri(-f.station.side)) f.station.side = -f.station.side;
}
function bygBjerg(i, j) {
  const k = nøgle(i, j), b = bjerge.get(k);
  if (!b) return;
  if (b.mesh) scene.remove(b.mesh);
  b.mesh = lavBjerg(b.niveau);
  // tunnelåbninger, hvor skinnerne går ind i bjerget fra en side uden bjerg
  const f = skinner.get(k);
  for (const r of f?.forb || []) if (!bjerge.has(nøgle(...nabo(i, j, r)))) b.mesh.add(lavPortal(r));
  b.mesh.position.copy(bræt.midt(i, j));
  scene.add(b.mesh);
}
function bygOmkring(i, j) {
  bygBjerg(i, j);
  for (const r of ["ø", "v", "s", "n"]) bygBjerg(...nabo(i, j, r));
}

// ---------- Skinner: læg, forbind og fjern ----------
function forbind(a, b) {
  const r = Object.keys(RETNING).find(r => a.i + RETNING[r][0] === b.i && a.j + RETNING[r][1] === b.j);
  if (!r || a.forb.includes(r) || a.forb.length >= 2 || b.forb.length >= 2) return false;
  a.forb.push(r); b.forb.push(MODSAT[r]);
  return true;
}
// Forbind til naboer, der har plads; helst til et spor, der ender her (så banen bliver hel)
function autoForbind(f, maks = 2) {
  const kandidater = Object.keys(RETNING).map(r => felt(...nabo(f.i, f.j, r)))
    .filter(n => n && n.forb.length < 2 && !f.forb.some(r => nabo(f.i, f.j, r)[0] === n.i && nabo(f.i, f.j, r)[1] === n.j))
    .sort((a, b) => b.forb.length - a.forb.length);
  const ændret = [];
  for (const n of kandidater) {
    if (f.forb.length >= maks) break;
    if (forbind(f, n)) ændret.push(n);
  }
  return ændret;
}
function sætSkinne(i, j, fra = null, maks = 2) {
  if (!kanBygge(i, j, "skinne")) return null;
  const k = nøgle(i, j);
  let f = skinner.get(k), ny = false;
  if (!f) {
    f = { i, j, forb: [], station: null, mesh: null };
    skinner.set(k, f); ny = true;
    fjernBlomst(k);
  }
  const ændret = [];
  if (fra && forbind(fra, f)) ændret.push(fra);
  if (ny && !fra) ændret.push(...autoForbind(f, maks));
  if (!ny && !ændret.length) return f;
  bygSkinne(f);
  ændret.forEach(bygSkinne);
  bygOmkring(i, j);
  if (ny) { pynt.hopInd(f.mesh, { fra: 0.3 }); Lyd.sæt(erVand(i, j) ? "træ" : "metal"); pynt.støv(bræt.midt(i, j, 0.1), { antal: 4, farve: "#e8dcc0", str: 0.25 }); }
  gemSnart();
  return f;
}
function fjernSkinne(f) {
  for (const r of f.forb) {
    const n = felt(...nabo(f.i, f.j, r));
    if (n) { n.forb = n.forb.filter(x => x !== MODSAT[r]); bygSkinne(n); }
  }
  if (f.station) fjernStation(f);
  skinner.delete(nøgle(f.i, f.j));
  pynt.hopUd(f.mesh);
  bygOmkring(f.i, f.j);
}

// ---------- Stationen og dyrene, der venter på perronen ----------
const DYRETYPER = ["gris", "faar", "ko", "hone", "and", "kanin", "kylling"];
function sætStation(i, j) {
  if (!kanBygge(i, j, "station")) return false;
  let f = felt(i, j);
  if (!f) f = sætSkinne(i, j);
  if (!f || f.station) return false;
  f.station = { side: 1 };
  bygSkinne(f);
  pynt.hopInd(f.mesh);
  Lyd.sæt("træ");
  nytVentende(f); nytVentende(f);
  gemSnart();
  return true;
}
function fjernStation(f) {
  for (const d of ventende.get(nøgle(f.i, f.j)) || []) { pynt.støv(d.krop.position.clone(), { antal: 6, farve: "#ffffff" }); scene.remove(d.krop); }
  ventende.delete(nøgle(f.i, f.j));
  f.station = null;
}
function nytVentende(f) {
  const k = nøgle(f.i, f.j), liste = ventende.get(k) || [];
  if (liste.length >= 2) return;
  const d = lavDyr(DYRETYPER[Math.floor(Math.random() * DYRETYPER.length)], 0.42);
  scene.add(d.krop);
  liste.push(d); ventende.set(k, liste);
  stilVentende(f);
  pynt.hopInd(d.krop);
}
function stilVentende(f) {
  const liste = ventende.get(nøgle(f.i, f.j));
  if (!liste || !f.station) return;
  const pladser = perronPladser(f.forb.length ? f.forb : ["ø"], f.station.side);
  liste.forEach((d, n) => {
    const p = pladser[n % 2].clone().add(bræt.midt(f.i, f.j));
    d.krop.position.copy(p);
    d.krop.rotation.y = Math.atan2(bræt.midt(f.i, f.j).x - p.x, bræt.midt(f.i, f.j).z - p.z);   // kigger ind mod sporet
  });
}

// ---------- Bjerge, træer og huse ----------
function sætBjerg(i, j) {
  if (!kanBygge(i, j, "bjerg")) return false;
  const k = nøgle(i, j);
  const b = bjerge.get(k) || { i, j, niveau: 0, mesh: null };
  b.niveau++;
  bjerge.set(k, b);
  fjernBlomst(k);
  bygOmkring(i, j);
  pynt.hopInd(b.mesh, { fra: 0.5 });
  Lyd.sæt("græs");
  gemSnart();
  return true;
}
function sætTing(i, j, type, variant = Math.floor(Math.random() * 12)) {
  if (!kanBygge(i, j, type)) return false;
  const k = nøgle(i, j);
  const mesh = type === "hus" ? lavHus(variant) : træ(0.75 + (variant % 4) * 0.08);
  mesh.position.copy(bræt.midt(i, j));
  mesh.rotation.y = type === "hus" ? (variant % 4) * Math.PI / 2 : variant * 0.7;
  scene.add(mesh);
  ting.set(k, { i, j, type, variant, mesh });
  fjernBlomst(k);
  pynt.hopInd(mesh);
  Lyd.sæt(type === "hus" ? "sten" : "træ");
  gemSnart();
  return true;
}
function fjernBlomst(k) { const b = blomster.get(k); if (b) { scene.remove(b); blomster.delete(k); } }

// Fjern det øverste i et felt: først ting, så stationen, så skinnerne og til sidst bjerget
function fjern(i, j) {
  const k = nøgle(i, j);
  if (ting.has(k)) { const t = ting.get(k); pynt.hopUd(t.mesh); ting.delete(k); }
  else if (skinner.get(k)?.station) { const f = skinner.get(k); fjernStation(f); bygSkinne(f); }
  else if (skinner.has(k)) fjernSkinne(skinner.get(k));
  else if (bjerge.has(k)) {
    const b = bjerge.get(k);
    b.niveau--;
    if (b.niveau <= 0) { scene.remove(b.mesh); bjerge.delete(k); }
    bygOmkring(i, j);
  } else return false;
  Lyd.knus("græs");
  pynt.støv(bræt.midt(i, j, 0.2), { antal: 7, farve: "#f3e6c8" });
  gemSnart();
  return true;
}

// ---------- Toget ----------
const tog = lavTog(scene, { felt, midt: (i, j) => bræt.midt(i, j) });
const iBjerg = p => { const f = bræt.felt(p); return f && bjerge.has(nøgle(f.i, f.j)); };
tog.vedStation = (i, j) => {
  Lyd.togFløjt();
  const f = felt(i, j), k = nøgle(i, j), liste = ventende.get(k) || [];
  // først hopper nogle af passagererne af …
  let forsinkelse = 0;
  const stigerAf = new Set();
  for (const p of [...passagerer]) {
    if (Math.random() < 0.5 || liste.length >= 2) continue;
    passagerer.splice(passagerer.indexOf(p), 1);
    liste.push(p.dyr); ventende.set(k, liste); stigerAf.add(p.dyr);
    hopFra(p.dyr, p.dyr.krop.getWorldPosition(new THREE.Vector3()), () => stilVentende(f), forsinkelse);
    scene.attach(p.dyr.krop);
    forsinkelse += 0.35;
  }
  // … og så hopper de ventende på, hvis der er plads
  for (const d of [...liste]) {
    if (stigerAf.has(d)) continue;                            // dem, der lige er stået af, bliver på perronen
    const ledig = ledigPlads();
    if (!ledig) break;
    liste.splice(liste.indexOf(d), 1);
    passagerer.push({ dyr: d, ...ledig });
    const holder = tog.holder[ledig.bil];
    const fra = d.krop.position.clone();
    holder.attach(d.krop);
    d.krop.position.copy(tog.pladser[ledig.bil][ledig.plads]);
    d.krop.rotation.set(0, Math.PI / 2, 0);
    hopTil(d, fra, forsinkelse);
    forsinkelse += 0.35;
  }
  opdaterTæller();
  setTimeout(() => { if (skinner.get(k)?.station) nytVentende(f); }, 4000);
};
function ledigPlads() {
  for (const bil of [1, 2]) for (const plads of [0, 1]) if (!passagerer.some(p => p.bil === bil && p.plads === plads)) return { bil, plads };
  return null;
}
// Dyrene hopper i en lille bue og siger deres lyd
const hop = [];
function hopTil(d, fraVerden, forsinkelse) {
  const holder = d.krop.parent, start = holder.worldToLocal(fraVerden.clone());
  hop.push({ d, fra: start, til: d.krop.position.clone(), t: -forsinkelse });
  d.krop.position.copy(start);
  setTimeout(() => d.sig(), forsinkelse * 1000);
}
function hopFra(d, fraVerden, færdig, forsinkelse) {
  hop.push({ d, fra: fraVerden.clone(), til: null, t: -forsinkelse, færdig });
}
function opdaterHop(dt) {
  for (let n = hop.length - 1; n >= 0; n--) {
    const h = hop[n];
    h.t += dt;
    if (h.t < 0) continue;
    if (!h.til) { h.færdig?.(); h.til = h.d.krop.position.clone(); h.fra = h.fra.clone(); if (h.d.krop.parent) h.d.krop.parent.worldToLocal(h.fra); }
    const k = Math.min(1, h.t / 0.55);
    h.d.krop.position.lerpVectors(h.fra, h.til, k);
    h.d.krop.position.y += Math.sin(k * Math.PI) * 0.6;
    if (k >= 1) hop.splice(n, 1);
  }
}
function opdaterTæller() { tæller.sæt(`🚂 ${passagerer.length} med toget`); }
tog.vedVend = () => Lyd.togFløjt();
tog.vedVæk = () => {
  pynt.røg(tog.holder[0].position.clone(), { antal: 8, str: 0.6 });
  for (const p of passagerer) p.dyr.krop.parent?.remove(p.dyr.krop);
  passagerer.length = 0;
  opdaterTæller();
  sætKørKnap(false);
};

// Toget stilles på stationen (eller det første stykke skinne), hvis det ikke allerede står på sporet
function findStart() {
  const liste = [...skinner.values()].filter(f => f.forb.length);
  return liste.find(f => f.station && f.forb.length === 2) || liste.find(f => f.forb.length === 2) || liste[0] || null;
}
function kør() {
  Lyd.klar();
  if (tog.kører) { tog.kører = false; sætKørKnap(false); return; }
  if (!tog.findes) {
    const f = findStart();
    if (!f) { ui.sig("Læg nogle skinner først!"); return; }
    tog.sætPå(f.i, f.j);
  }
  tog.kører = true;
  Lyd.togFløjt();
  sætKørKnap(true);
}

// ---------- En and svømmer op og ned ad floden ----------
const and = lavDyr("and", 0.4);
scene.add(and.krop);
let andVej = 1, andRetning = 1;

// ---------- Fingeren: tryk og træk ----------
let værktøj = "skinne", tegner = null, trykPåTing = null;
const klikbare = () => [land.gruppe, ...[...bjerge.values()].map(b => b.mesh), ...[...ting.values()].map(t => t.mesh), ...[...skinner.values()].map(f => f.mesh)].filter(Boolean);
function feltUnder(x, y) {
  const r = motor.ramTing(x, y, klikbare());
  if (!r) return bræt.felt(motor.ramPlan(x, y, 0));
  const n = r.face ? r.face.normal.clone().transformDirection(r.object.matrixWorld) : new THREE.Vector3(0, 1, 0);
  return bræt.felt(r.point.clone().addScaledVector(n, -0.05));
}
function dyrEllerTog(x, y) {
  const dyr = [and, ...passagerer.map(p => p.dyr), ...[...ventende.values()].flat()];
  const r = motor.ramTing(x, y, [...dyr.map(d => d.krop), ...(tog.findes ? tog.holder : [])]);
  if (!r) return null;
  const d = dyr.find(d => { let o = r.object; while (o) { if (o === d.krop) return true; o = o.parent; } return false; });
  return d ? { dyr: d } : { tog: true };
}
function visSpøgelse(fe) {
  if (!fe) { spøgelse.skjul(); return; }
  const k = nøgle(fe.i, fe.j), ok = værktøj === "fjern" ? (ting.has(k) || skinner.has(k) || bjerge.has(k)) : kanBygge(fe.i, fe.j, værktøj);
  const h = bjerge.get(k)?.niveau || 0;
  spøgelse.vis(bræt.midt(fe.i, fe.j, værktøj === "bjerg" ? h : (skinner.has(k) || ting.has(k) ? 0 : 0)), 1, værktøj === "bjerg" ? 1 : 0.12, 1, ok);
}
function brugVærktøj(fe, fra) {
  if (!fe) return;
  if (værktøj === "skinne") return sætSkinne(fe.i, fe.j, fra ? felt(fra.i, fra.j) : null, fra ? 2 : 1);
  if (værktøj === "station") return sætStation(fe.i, fe.j);
  if (værktøj === "bjerg") return sætBjerg(fe.i, fe.j);
  if (værktøj === "træ" || værktøj === "hus") return sætTing(fe.i, fe.j, værktøj);
  if (værktøj === "fjern") return fjern(fe.i, fe.j);
}
motor.på("ned", p => {
  Lyd.klar();
  trykPåTing = dyrEllerTog(p.x, p.y);
  if (trykPåTing) return;
  const fe = feltUnder(p.x, p.y);
  visSpøgelse(fe);
  if (!fe) return;
  tegner = { sidste: fe, første: fe };
  brugVærktøj(fe, null);
});
motor.på("flyt", p => {
  if (trykPåTing) return;
  const fe = feltUnder(p.x, p.y);
  visSpøgelse(fe);
  if (!tegner || !fe) return;
  // gå ét felt ad gangen hen til fingeren, så der aldrig springes et felt over
  let { i, j } = tegner.sidste;
  for (let sikker = 0; (i !== fe.i || j !== fe.j) && sikker < 30; sikker++) {
    const fra = { i, j };
    if (Math.abs(fe.i - i) >= Math.abs(fe.j - j)) i += Math.sign(fe.i - i); else j += Math.sign(fe.j - j);
    if (værktøj === "bjerg" && bjerge.has(nøgle(i, j))) continue;   // træk maler kun nye bjerge (et lag)
    brugVærktøj({ i, j }, værktøj === "skinne" ? fra : null);
  }
  tegner.sidste = fe;
});
motor.på("svæv", p => visSpøgelse(feltUnder(p.x, p.y)));
motor.på("afbryd", () => { tegner = null; trykPåTing = null; spøgelse.skjul(); });
motor.på("op", p => {
  if (trykPåTing) {
    if (p.tryk) {
      if (trykPåTing.dyr) { trykPåTing.dyr.hop(); trykPåTing.dyr.sig(); pynt.hjerte(trykPåTing.dyr.krop.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.8, 0))); }
      else { Lyd.togFløjt(); pynt.røg(tog.skorsten(), { antal: 4, str: 0.5 }); }
    }
    trykPåTing = null;
    return;
  }
  // til sidst: forbind det sidste stykke til et spor, der ender ved siden af (så en rundtur lukker sig)
  if (tegner && værktøj === "skinne") {
    const f = felt(tegner.sidste.i, tegner.sidste.j);
    if (f) { const ændret = autoForbind(f); if (ændret.length) { bygSkinne(f); ændret.forEach(bygSkinne); bygOmkring(f.i, f.j); } }
  }
  tegner = null;
  if (!matchMedia("(hover: hover)").matches) spøgelse.skjul();
});

// ---------- Gem og hent ----------
let gemTimer = 0;
function gemSnart() {
  clearTimeout(gemTimer);
  gemTimer = setTimeout(() => gem("togland", {
    skinner: [...skinner.values()].map(f => [f.i, f.j, f.forb.join(""), f.station ? f.station.side : 0]),
    bjerge: [...bjerge.values()].map(b => [b.i, b.j, b.niveau]),
    ting: [...ting.values()].map(t => [t.i, t.j, t.type, t.variant]),
  }), 400);
}
function startLand() {
  // en rundtur med to broer, en tunnel gennem bjerget og en station
  const rundt = [];
  for (let i = 3; i <= 13; i++) rundt.push([i, 3]);
  for (let j = 4; j <= 8; j++) rundt.push([13, j]);
  for (let i = 12; i >= 3; i--) rundt.push([i, 8]);
  for (let j = 7; j >= 4; j--) rundt.push([3, j]);
  const forb = new Map(rundt.map(([i, j]) => [nøgle(i, j), []]));
  rundt.forEach(([i, j], n) => {
    const [ni, nj] = rundt[(n + 1) % rundt.length];
    const r = Object.keys(RETNING).find(r => i + RETNING[r][0] === ni && j + RETNING[r][1] === nj);
    forb.get(nøgle(i, j)).push(r); forb.get(nøgle(ni, nj)).push(MODSAT[r]);
  });
  return {
    skinner: rundt.map(([i, j]) => [i, j, forb.get(nøgle(i, j)).join(""), i === 5 && j === 8 ? 1 : 0]),
    bjerge: [[13, 5, 2], [13, 6, 2], [14, 5, 2], [14, 6, 1], [12, 5, 1], [14, 4, 1], [15, 5, 1], [15, 6, 1], [14, 7, 1]],
    ting: [[1, 1, "træ", 1], [2, 10, "træ", 2], [5, 1, "træ", 3], [14, 1, "træ", 0], [14, 10, "træ", 1], [11, 10, "træ", 2], [6, 5, "træ", 3],
      [1, 6, "træ", 0], [12, 1, "træ", 2], [4, 10, "hus", 0], [6, 10, "hus", 5], [2, 4, "hus", 3], [11, 6, "hus", 1]],
  };
}
function hentLand() {
  const data = hent("togland") || startLand();
  for (const [i, j, forb, side] of data.skinner || []) {
    if (!inde(i, j)) continue;
    skinner.set(nøgle(i, j), { i, j, forb: [...forb].filter(r => RETNING[r]), station: side ? { side } : null, mesh: null });
  }
  for (const [i, j, niveau] of data.bjerge || []) if (inde(i, j) && !erVand(i, j)) bjerge.set(nøgle(i, j), { i, j, niveau: Math.min(3, niveau), mesh: null });
  for (const f of skinner.values()) bygSkinne(f);
  for (const b of bjerge.values()) bygBjerg(b.i, b.j);
  for (const [i, j, type, variant] of data.ting || []) sætTing(i, j, type, variant);
  for (const f of skinner.values()) if (f.station) { nytVentende(f); nytVentende(f); }
  // blomster på nogle af de tomme græsfelter
  const r = frø(5), farver = ["#ff5a5a", "#ffd23f", "#ff8ad1", "#ffffff", "#9b5de5"];
  for (let i = 0; i < B; i++) for (let j = 0; j < D; j++) {
    const k = nøgle(i, j);
    if (r() > 0.16 || erVand(i, j) || skinner.has(k) || ting.has(k) || bjerge.has(k) || erPerron(i, j)) continue;
    const b = blomst(farver[Math.floor(r() * farver.length)]);
    b.position.copy(bræt.midt(i, j)).add(new THREE.Vector3((r() - 0.5) * 0.6, 0, (r() - 0.5) * 0.6));
    scene.add(b); blomster.set(k, b);
  }
  const start = findStart();
  if (start) tog.sætPå(start.i, start.j);
}

// ---------- Knapperne ----------
const ui = lavUI({ titel: "Togland", farve: "#2fb85a", tint: "#e8f7ec", motor });
const tæller = ui.chip("");
function mini(type) {
  if (type === "skinne") return lavSkinneMesh(["ø", "s"]);
  if (type === "station") return lavSkinneMesh(["ø", "v"], { station: { side: 1 } });
  if (type === "bjerg") return lavBjerg(2);
  if (type === "træ") return træ(0.9);
  if (type === "hus") return lavHus(1);
  return null;
}
const VÆRKTØJER = [["skinne", "Skinner"], ["station", "Station"], ["bjerg", "Bjerg"], ["træ", "Træ"], ["hus", "Hus"], ["fjern", "Fjern"]];
ui.værktøjer(VÆRKTØJER.map(([id, navn]) => {
  const m = mini(id);
  return { id, navn, ikon: m ? lavIkon(motor.renderer, m) : null, svg: m ? null : "viske" };
}), "skinne", (id, trykket) => { værktøj = id; if (trykket) Lyd.vælg(); });
ui.lilleKnap({ ikon: "fløjt", tekst: "Fløjt" }, () => { Lyd.klar(); Lyd.togFløjt(); if (tog.findes) pynt.røg(tog.skorsten(), { antal: 4, str: 0.5 }); });
const kørKnap = ui.storKnap({ tekst: "Kør!", ikon: "spil", baggrund: "#2fb85a", skygge: "#1f8a40" }, kør);
function sætKørKnap(kører) {
  kørKnap.innerHTML = ui.svg(kører ? "stop" : "spil", 46) + `<span>${kører ? "Stop" : "Kør!"}</span>`;
  kørKnap.style.setProperty("--bg", kører ? "#e2453c" : "#2fb85a");
  kørKnap.style.setProperty("--skygge", kører ? "#a12619" : "#1f8a40");
  kørKnap.setAttribute("aria-label", kører ? "Stop toget" : "Kør med toget");
}

// ---------- Hvert billede ----------
let røgTid = 0, tjukTid = 0, faldTid = 0;
motor.påBillede((dt) => {
  land.opdater(dt);
  tog.opdater(dt);
  opdaterHop(dt);
  const kørerNu = tog.kører && tog.pause <= 0;
  // røg fra skorstenen og tjuk-tjuk (men ikke inde i tunnelen)
  if (tog.findes && kørerNu) {
    røgTid -= dt; tjukTid -= dt;
    const inde = iBjerg(tog.holder[0].position);
    if (røgTid <= 0 && !inde) { røgTid = 0.22; pynt.røg(tog.skorsten(), { str: 0.32, fart: 0.9, liv: 1.4 }); }
    if (tjukTid <= 0) { tjukTid = 0.3; Lyd.togKør(9); }
  }
  // dyrene i vognene gemmer sig i tunnelen, så de ikke stikker op gennem bjerget
  for (const p of passagerer) {
    p.dyr.animer(dt, 0);
    p.dyr.krop.visible = !iBjerg(tog.holder[p.bil].position);
  }
  for (const liste of ventende.values()) for (const d of liste) d.animer(dt, 0);
  // anden svømmer frem og tilbage ad floden
  andVej += andRetning * dt * 0.35;
  if (andVej > FLOD.length - 1.6) andRetning = -1;
  if (andVej < 0.6) andRetning = 1;
  andVej = Math.min(FLOD.length - 1.01, Math.max(0, andVej));
  const n = Math.floor(andVej), k = andVej - n, [a1, b1] = FLOD[n], [a2, b2] = FLOD[Math.min(n + 1, FLOD.length - 1)];
  const p = bræt.midt(a1, b1, -0.24).lerp(bræt.midt(a2, b2, -0.24), k);
  const før = and.krop.position.clone();
  and.krop.position.copy(p);
  if (før.distanceToSquared(p) > 1e-6) and.krop.rotation.y = Math.atan2(p.x - før.x, p.z - før.z);
  and.animer(dt, 0.2);
  // skum for foden af vandfaldet
  faldTid -= dt;
  if (faldTid <= 0) { faldTid = 0.25; pynt.røg(land.faldPunkt.clone(), { str: 0.5, fart: 0.4, liv: 1, spredning: 0.6 }); }
});

hentLand();
opdaterTæller();
motor.start();
document.getElementById("henter").classList.add("væk");
window.toglandKlar = true;
