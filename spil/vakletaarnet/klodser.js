// ===== Træklodserne i Vakletårnet =====
// Hver klods har en form til billedet (three.js) og en eller flere kasser/ruller til fysikken (Rapier).
// Klodsens nulpunkt er midt i bunden, så den er nem at stille oven på noget.
import * as THREE from "../byg-faelles/three.js";

export const FARVER = ["#e2453c", "#f5c518", "#3b82d6", "#2fb85a", "#f28c38", "#9b5de5", "#ff6fa0"];
const BOGSTAVER = "ABCDEFGHIJKLMNOPRSTUVYÆØÅ";

// ---------- Træårer: et lyst mønster, der farves af klodsens farve ----------
let korn = null;
function træKorn() {
  if (korn) return korn;
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d");
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 64, 64);
  g.strokeStyle = "rgba(120,80,40,.10)"; g.lineWidth = 2;
  for (let y = 4; y < 64; y += 7) { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(20, y + 3, 40, y - 3, 64, y + 1); g.stroke(); }
  korn = new THREE.CanvasTexture(c); korn.colorSpace = THREE.SRGBColorSpace; korn.wrapS = korn.wrapT = THREE.RepeatWrapping;
  return korn;
}
const matLager = new Map();
function træ(f) {
  if (!matLager.has(f)) matLager.set(f, new THREE.MeshLambertMaterial({ color: f, map: træKorn() }));
  return matLager.get(f);
}
// Terningerne har et bogstav på hver side, ligesom rigtige legeklodser
function bogstavMat(f, bogstav) {
  const nøgle = f + bogstav;
  if (matLager.has(nøgle)) return matLager.get(nøgle);
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = f; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 8; g.strokeRect(10, 10, 108, 108);
  g.fillStyle = "#ffffff"; g.font = "900 78px ui-rounded, 'Arial Rounded MT Bold', system-ui, sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(bogstav, 64, 70);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshLambertMaterial({ map: t });
  matLager.set(nøgle, m);
  return m;
}

// ---------- Formerne ----------
function bueForm() {
  const s = new THREE.Shape();
  s.moveTo(-1, 0); s.lineTo(-0.5, 0); s.lineTo(-0.5, 0.3);
  s.absarc(0, 0.3, 0.5, Math.PI, 0, true);
  s.lineTo(0.5, 0); s.lineTo(1, 0); s.lineTo(1, 1.2); s.lineTo(-1, 1.2); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 16 });
  g.translate(0, 0, -0.5);
  return g;
}
function tagForm() {
  const s = new THREE.Shape();
  s.moveTo(-1, 0); s.lineTo(1, 0); s.lineTo(0, 1); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false });
  g.translate(0, 0, -0.5);
  return g;
}
const GEO = {
  terning: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
  planke: new THREE.BoxGeometry(3, 0.4, 1).translate(0, 0.2, 0),
  bue: bueForm(),
  rulle: new THREE.CylinderGeometry(0.5, 0.5, 1, 28).translate(0, 0.5, 0),
  tag: tagForm(),
};

// navn = det der står på knappen · fod = halv bredde/dybde (til at finde ud af, hvad klodsen skal stå på)
// fysik = kasser { k: [halve mål], p: [midte] }, ruller { r, h, p } eller en spids form { punkter }
export const KLODSER = {
  terning: { navn: "Terning", højde: 1, fod: [0.5, 0.5], fysik: [{ k: [0.5, 0.5, 0.5], p: [0, 0.5, 0] }] },
  planke: { navn: "Planke", højde: 0.4, fod: [1.5, 0.5], fysik: [{ k: [1.5, 0.2, 0.5], p: [0, 0.2, 0] }] },
  bue: { navn: "Bue", højde: 1.2, fod: [1, 0.5], fysik: [{ k: [0.25, 0.6, 0.5], p: [-0.75, 0.6, 0] }, { k: [0.25, 0.6, 0.5], p: [0.75, 0.6, 0] }, { k: [0.5, 0.2, 0.5], p: [0, 1.0, 0] }] },
  rulle: { navn: "Rulle", højde: 1, fod: [0.5, 0.5], fysik: [{ r: 0.5, h: 1, p: [0, 0.5, 0] }] },
  tag: { navn: "Tag", højde: 1, fod: [1, 0.5], fysik: [{ punkter: [-1, 0, -0.5, 1, 0, -0.5, 0, 1, -0.5, -1, 0, 0.5, 1, 0, 0.5, 0, 1, 0.5] }] },
};

// ---------- Byg billedet af en klods i en bestemt farve ----------
let bogstavNr = 0;
export function lavKlodsMesh(type, f) {
  let mat;
  if (type === "terning") mat = bogstavMat(f, BOGSTAVER[bogstavNr++ % BOGSTAVER.length]);
  else mat = træ(f);
  const m = new THREE.Mesh(GEO[type], mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}
// Spøgelset af klodsen: hvidt og gennemsigtigt
const spøgelsesMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, depthWrite: false });
export function lavSpøgelsesKlods(type) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(GEO[type], spøgelsesMat));
  const kant = new THREE.LineSegments(new THREE.EdgesGeometry(GEO[type], 30), new THREE.LineBasicMaterial({ color: 0xffffff }));
  g.add(kant);
  g.renderOrder = 5;
  return g;
}

// ---------- Lav fysik-delene til en klods ----------
export function lavKollidere(RAPIER, type) {
  return KLODSER[type].fysik.map(d => {
    let desc;
    if (d.k) desc = RAPIER.ColliderDesc.cuboid(...d.k);
    else if (d.r) desc = RAPIER.ColliderDesc.cylinder(d.h / 2, d.r);
    else desc = RAPIER.ColliderDesc.convexHull(new Float32Array(d.punkter));
    if (d.p) desc.setTranslation(...d.p);
    return desc.setFriction(0.9).setRestitution(0.02).setDensity(1);
  });
}
