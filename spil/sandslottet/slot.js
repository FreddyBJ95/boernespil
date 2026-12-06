// ===== Det man bygger af sand i Sandslottet: tårne, mure, flag og pynt =====
import * as THREE from "../byg-faelles/three.js";
import { figur, del, mønsterMat, kasseGeo, blokMat } from "../byg-faelles/klods.js";

export const TÅRNHØJDE = 0.62, MURHØJDE = 0.75;
const tinde = "#e2bd78";

// ---------- Et tårn lavet med spanden: lidt smallere foroven og med tinder rundt om kanten ----------
export function lavTårn(niveau) {
  const g = new THREE.Group();
  for (let n = 0; n < niveau; n++) {
    const r = 0.42 - n * 0.06;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.86, r, TÅRNHØJDE, 20), mønsterMat("sandside"));
    m.position.y = n * TÅRNHØJDE + TÅRNHØJDE / 2;
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    // spandens kant: en lille vulst nederst
    const vulst = new THREE.Mesh(new THREE.TorusGeometry(r * 0.98, 0.03, 6, 20), mønsterMat("vådsand"));
    vulst.rotation.x = Math.PI / 2; vulst.position.y = n * TÅRNHØJDE + 0.04;
    g.add(vulst);
  }
  const top = niveau * TÅRNHØJDE, r = (0.42 - (niveau - 1) * 0.06) * 0.86;
  const tinder = [];
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4;
    tinder.push({ s: [0.13, 0.13, 0.13], p: [Math.cos(a) * r * 0.8, top + 0.065, Math.sin(a) * r * 0.8], f: tinde, r: -a });
  }
  tinder.push({ s: [0.14, 0.02, 0.14], p: [0, top + 0.005, 0], f: "#d9b16a" });
  g.add(figur(tinder));
  g.userData.top = top;
  return g;
}

// ---------- En mur: en sandblok med en tinde ovenpå (står mure ved siden af hinanden, ligner de én lang mur) ----------
export function lavMur(niveau) {
  const g = new THREE.Group();
  const h = niveau * MURHØJDE;
  const m = new THREE.Mesh(kasseGeo(1, h, 0.9), blokMat("sand", "sandside", "sandside"));
  m.position.y = h / 2;
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  g.add(figur([del(0.34, 0.24, 0.34, -0.25, h, 0, tinde), del(0.34, 0.24, 0.34, 0.25, h, 0, tinde)]));
  g.userData.top = h + 0.24;
  return g;
}

// ---------- Et flag på en pind ----------
export function lavFlag(farve) {
  const g = new THREE.Group();
  g.add(figur([del(0.05, 0.9, 0.05, 0, 0, 0, "#7a4f2a"), del(0.09, 0.05, 0.09, 0, 0.9, 0, "#ffd23f")]));
  const form = new THREE.Shape();
  form.moveTo(0, 0); form.lineTo(0.5, -0.14); form.lineTo(0, -0.3); form.closePath();
  const flag = new THREE.Mesh(new THREE.ShapeGeometry(form), new THREE.MeshLambertMaterial({ color: farve, side: THREE.DoubleSide }));
  flag.position.set(0.02, 0.88, 0);
  flag.castShadow = true;
  g.add(flag);
  g.userData.flag = flag;
  return g;
}

// ---------- Pynt: muslingeskaller, søstjerner og småsten ----------
export function lavPynt(variant) {
  const v = variant % 4;
  if (v === 0) {                                              // søstjerne
    const form = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.1 : 0.26; i ? form.lineTo(Math.cos(a) * r, Math.sin(a) * r) : form.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const geo = new THREE.ExtrudeGeometry(form, { depth: 0.05, bevelEnabled: false });
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: "#f28c38" }));
    m.rotation.x = -Math.PI / 2; m.castShadow = true;
    const g = new THREE.Group(); g.add(m); g.rotation.y = variant;
    return g;
  }
  if (v === 1 || v === 2) {                                   // muslingeskal: en halv kugle med riller
    const farve = v === 1 ? "#ffc2d4" : "#fff1dd";
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: farve }));
    m.scale.set(1, 0.45, 0.8); m.castShadow = true;
    const g = new THREE.Group(); g.add(m);
    g.add(figur([0, 1, 2].map(k => ({ s: [0.02, 0.03, 0.3], p: [-0.08 + k * 0.08, 0.06, 0], f: v === 1 ? "#ff9fbd" : "#e9d6bc", r: (k - 1) * 0.25 }))));
    g.rotation.y = variant;
    return g;
  }
  return figur([del(0.22, 0.12, 0.18, 0, 0, 0, "#9aa0a8", variant), del(0.14, 0.1, 0.12, 0.16, 0, 0.1, "#b8bec6", variant * 2)]);   // småsten
}

// ---------- Spanden og skovlen, der ligger på stranden (bare pynt) ----------
export function lavSpand() {
  const g = new THREE.Group();
  const spand = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.55, 18, 1, true), new THREE.MeshLambertMaterial({ color: "#e2453c", side: THREE.DoubleSide }));
  spand.position.y = 0.275; spand.castShadow = true;
  const bund = new THREE.Mesh(new THREE.CircleGeometry(0.26, 18), new THREE.MeshLambertMaterial({ color: "#9e2a22" }));
  bund.rotation.x = -Math.PI / 2; bund.position.y = 0.01;
  const hank = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.02, 6, 20, Math.PI), new THREE.MeshLambertMaterial({ color: "#ffd23f" }));
  hank.position.y = 0.55;
  g.add(spand, bund, hank);
  g.add(figur([del(1.0, 0.06, 0.09, 0.9, 0, 0.1, "#ffd23f", 0.4), del(0.4, 0.04, 0.42, 1.4, 0, 0.32, "#3b82d6", 0.4)]));
  return g;
}
