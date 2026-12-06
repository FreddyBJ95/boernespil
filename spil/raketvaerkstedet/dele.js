// ===== Raketdelene, affyringsrampen og planeterne i Raketværkstedet =====
// Hver del står med bunden på y = 0 og er rund om y-aksen, så de kan stables oven på hinanden.
import * as THREE from "../byg-faelles/three.js";
import { figur, del } from "../byg-faelles/klods.js";

const mat = new Map();
const lam = f => mat.get(f) || mat.set(f, new THREE.MeshLambertMaterial({ color: f })).get(f);
function rund(g, rTop, rBund, h, farve, y = 0, x = 0, z = 0, seg = 20) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBund, h, seg), lam(farve));
  m.position.set(x, y + h / 2, z);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return m;
}
function bånd(g, r, y, farve, tyk = 0.08) { return rund(g, r + 0.02, r + 0.02, tyk, farve, y); }

// ---------- Ansigtet i vinduet: piloten smiler ----------
let ansigt = null;
function ansigtMat() {
  if (ansigt) return ansigt;
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = "#9fd7f7"; g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#ffd9b8"; g.beginPath(); g.arc(64, 72, 40, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#1a1033";
  g.beginPath(); g.arc(50, 64, 6, 0, Math.PI * 2); g.arc(78, 64, 6, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#1a1033"; g.lineWidth = 5; g.lineCap = "round";
  g.beginPath(); g.arc(64, 78, 16, 0.2, Math.PI - 0.2); g.stroke();
  g.fillStyle = "rgba(255,255,255,.55)"; g.beginPath(); g.ellipse(36, 30, 16, 9, -0.6, 0, Math.PI * 2); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return (ansigt = new THREE.MeshBasicMaterial({ map: t }));
}

// ---------- De seks slags dele ----------
// navn = knappens tekst · højde = hvor meget delen fylder i stakken · brændstof = hvor langt den hjælper raketten
export const DELE = {
  motor: { navn: "Motor", højde: 0.55, brændstof: 0 },
  tank: { navn: "Tank", højde: 1.1, brændstof: 1 },
  vindue: { navn: "Vindue", højde: 1.0, brændstof: 0 },
  vinger: { navn: "Vinger", højde: 0.8, brændstof: 0 },
  booster: { navn: "Booster", højde: 1.0, brændstof: 1 },
  spids: { navn: "Spids", højde: 0.95, brændstof: 0 },
};
// vend = hvilken retning vinduet skal kigge (mod kameraet)
export function lavDel(type, vend = Math.PI / 4) {
  const g = new THREE.Group();
  if (type === "motor") {
    rund(g, 0.28, 0.42, 0.38, "#3a3348", 0);
    rund(g, 0.46, 0.46, 0.17, "#59606e", 0.38);
    bånd(g, 0.3, 0.06, "#f28c38", 0.05);
  } else if (type === "tank") {
    rund(g, 0.5, 0.5, 1.1, "#3b82d6");
    bånd(g, 0.5, 0.45, "#f5c518", 0.16);
    bånd(g, 0.5, 0.02, "#2d5fa8", 0.06); bånd(g, 0.5, 1.02, "#2d5fa8", 0.06);
  } else if (type === "vindue") {
    rund(g, 0.5, 0.5, 1.0, "#f4f1ea");
    bånd(g, 0.5, 0.06, "#e2453c", 0.1);
    const vindue = new THREE.Group();
    const kant = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.05, 8, 24), lam("#8b93a3"));
    const glas = new THREE.Mesh(new THREE.CircleGeometry(0.26, 24), ansigtMat());
    kant.position.z = glas.position.z = 0.5; glas.position.z = 0.505;
    vindue.add(kant, glas);
    vindue.position.y = 0.55;
    vindue.rotation.y = vend;
    g.add(vindue);
  } else if (type === "vinger") {
    rund(g, 0.45, 0.45, 0.8, "#59606e");
    const form = new THREE.Shape();
    form.moveTo(0, 0); form.lineTo(0.55, -0.1); form.lineTo(0.55, 0.15); form.lineTo(0, 0.8); form.closePath();
    const geo = new THREE.ExtrudeGeometry(form, { depth: 0.1, bevelEnabled: false });
    geo.translate(0.4, 0, -0.05);
    for (let k = 0; k < 4; k++) {
      const v = new THREE.Mesh(geo, lam("#e2453c"));
      v.rotation.y = k * Math.PI / 2 + Math.PI / 4;
      v.castShadow = true;
      g.add(v);
    }
  } else if (type === "booster") {
    rund(g, 0.5, 0.5, 1.0, "#f4f1ea");
    bånd(g, 0.5, 0.42, "#f28c38", 0.16);
    for (const s of [-1, 1]) {
      const b = new THREE.Group();
      rund(b, 0.2, 0.2, 0.9, "#f28c38", 0.05);
      const top = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.32, 16), lam("#e2453c"));
      top.position.y = 1.11; b.add(top);
      rund(b, 0.14, 0.2, 0.12, "#3a3348", -0.07);
      // boosterne sidder ude i siderne, set fra kameraet, så man kan se dem begge
      b.position.set(s * 0.68 * Math.cos(vend), 0, -s * 0.68 * Math.sin(vend));
      g.add(b);
    }
  } else if (type === "spids") {
    const kegle = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.8, 20), lam("#e2453c"));
    kegle.position.y = 0.4; kegle.castShadow = true;
    g.add(kegle);
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), lam("#f5c518"));
    top.position.y = 0.84; g.add(top);
  }
  g.userData.type = type;
  return g;
}

// ---------- Flammen under motoren ----------
export function lavFlamme() {
  const g = new THREE.Group();
  const ydre = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.3, 16, 1, true), new THREE.MeshBasicMaterial({ color: "#ff8c1a", transparent: true, opacity: 0.85 }));
  ydre.rotation.x = Math.PI; ydre.position.y = -0.65;
  const indre = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.8, 16), new THREE.MeshBasicMaterial({ color: "#fff3a0" }));
  indre.rotation.x = Math.PI; indre.position.y = -0.4;
  g.add(ydre, indre);
  g.visible = false;
  return g;
}

// ---------- Affyringsrampen med gul-sorte striber og tårnet med armen ----------
export function lavRampe() {
  const g = new THREE.Group();
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const x = c.getContext("2d");
  x.fillStyle = "#f5c518"; x.fillRect(0, 0, 64, 64);
  x.fillStyle = "#2d2738";
  for (let i = -64; i < 128; i += 22) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 11, 0); x.lineTo(i - 53, 64); x.lineTo(i - 64, 64); x.fill(); }
  const striber = new THREE.CanvasTexture(c); striber.colorSpace = THREE.SRGBColorSpace; striber.wrapS = striber.wrapT = THREE.RepeatWrapping; striber.repeat.set(6, 1);
  const plade = new THREE.Mesh(new THREE.BoxGeometry(5, 0.3, 5), [lam("#9aa3b2"), lam("#9aa3b2"), lam("#a7afbd"), lam("#59606e"), lam("#9aa3b2"), lam("#9aa3b2")]);
  plade.position.y = 0.15; plade.receiveShadow = plade.castShadow = true;
  g.add(plade);
  const kantMat = new THREE.MeshLambertMaterial({ map: striber });
  for (const [px, pz, langs] of [[0, -2.3, 0], [0, 2.3, 0], [-2.3, 0, 1], [2.3, 0, 1]]) {
    const k = new THREE.Mesh(new THREE.BoxGeometry(langs ? 4.2 : 5, 0.02, 0.4), kantMat);
    k.position.set(px, 0.31, pz); k.rotation.y = langs ? Math.PI / 2 : 0; k.receiveShadow = true;
    g.add(k);
  }
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.1, 32), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.7 }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.315;
  g.add(ring);

  // tårnet: et rødt gitter med en arm, der svinger væk, når raketten letter
  const tårn = new THREE.Group();
  const dele = [];
  for (const [px, pz] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) dele.push(del(0.1, 6.4, 0.1, px, 0, pz, "#d9483b"));
  for (let y = 0.8; y < 6.4; y += 1) { dele.push(del(0.9, 0.08, 0.08, 0, y, -0.4, "#b8382d"), del(0.9, 0.08, 0.08, 0, y, 0.4, "#b8382d"), del(0.08, 0.08, 0.9, -0.4, y, 0, "#b8382d"), del(0.08, 0.08, 0.9, 0.4, y, 0, "#b8382d")); }
  dele.push(del(1.0, 0.12, 1.0, 0, 6.4, 0, "#59606e"), del(0.2, 0.2, 0.2, 0, 6.52, 0, "#ff5a5a"));
  tårn.add(figur(dele));
  const arm = figur([del(1.2, 0.14, 0.3, 0.6, 0, 0, "#59606e"), del(0.1, 0.3, 0.34, 1.15, -0.1, 0, "#59606e")]);
  arm.position.set(0.4, 3.6, 0);
  tårn.add(arm);
  tårn.position.set(-1.75, 0.3, -1.75);
  tårn.rotation.y = -Math.PI / 4;
  g.add(tårn);
  g.userData = { arm, lampe: tårn };
  return g;
}

// ---------- Planeterne man kan lande på ----------
export const PLANETER = [
  { id: "maane", navn: "Månen", brændstof: 1, farve: "#d9d4c4", plet: "#b9b29e", knap: "#e9e4d2" },
  { id: "mars", navn: "Mars", brændstof: 2, farve: "#d9603a", plet: "#a8432a", knap: "#e0603a" },
  { id: "saturn", navn: "Saturn", brændstof: 3, farve: "#e8b867", plet: "#c9924a", knap: "#f2b24c", ring: true },
];
export const R = 9;                                         // planetens radius: toppen ligger i y = 0
export function lavPlanet(p) {
  const g = new THREE.Group();
  const kugle = new THREE.Mesh(new THREE.SphereGeometry(R, 48, 32), lam(p.farve));
  kugle.receiveShadow = true;
  g.add(kugle);
  // kratere og pletter: små, flade kugler spredt ud over overfladen
  let n = 7;
  const tilf = () => { n = (n * 9301 + 49297) % 233280; return n / 233280; };
  for (let k = 0; k < 60; k++) {
    const v = new THREE.Vector3(tilf() - 0.5, tilf() * 0.9 + 0.1, tilf() - 0.5).normalize();
    if (k < 6) v.set((tilf() - 0.5) * 0.5, 1, (tilf() - 0.5) * 0.5).normalize();
    if (Math.abs(v.x) < 0.08 && Math.abs(v.z) < 0.08) continue;   // ikke lige der, hvor raketten lander
    const s = 0.4 + tilf() * 1.2;
    const plet = new THREE.Mesh(new THREE.SphereGeometry(s, 16, 8), lam(p.plet));
    plet.position.copy(v).multiplyScalar(R - s * 0.75);
    plet.scale.set(1, 0.3, 1);
    plet.lookAt(plet.position.clone().multiplyScalar(2));
    plet.rotateX(Math.PI / 2);
    g.add(plet);
  }
  if (p.ring) {
    for (const [r1, r2, f] of [[12, 14.5, "#f2d59a"], [14.8, 16.5, "#d9b06a"]]) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r1, r2, 96), new THREE.MeshLambertMaterial({ color: f, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
      ring.rotation.x = -Math.PI / 2 + 0.25;
      g.add(ring);
    }
  }
  g.position.y = -R;
  return g;
}
// Flaget, der plantes, når man er landet
export function lavLandingsFlag() {
  const g = new THREE.Group();
  g.add(figur([del(0.06, 1.4, 0.06, 0, 0, 0, "#d9d9d9")]));
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.45), new THREE.MeshLambertMaterial({ color: "#e2453c", side: THREE.DoubleSide }));
  flag.position.set(0.38, 1.18, 0);
  g.add(flag);
  g.add(figur([del(0.2, 0.12, 0.02, 0.38, 1.13, 0.01, "#ffd23f"), del(0.2, 0.12, 0.02, 0.38, 1.13, -0.01, "#ffd23f")]));
  return g;
}
